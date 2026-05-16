import nodemailer from "nodemailer";
import { getPool, isDatabaseConfigured } from "../lib/db.mjs";

let transporter;

function isInStock(status) {
  if (!status) {
    return false;
  }

  const normalized = String(status).toLowerCase();
  if (/out of stock|sold out|在庫切れ|欠品/.test(normalized)) {
    return false;
  }

  return /在庫|stock|available|instock|残り/.test(normalized);
}

function shouldQueueNotification(rule, event) {
  const threshold = Number(rule.threshold_percent || 0);
  const diffPercent = Math.abs(event.diffPercent ?? 0);

  if (event.changeType === "price_down") {
    return rule.notify_on_price_down && diffPercent >= threshold;
  }

  if (event.changeType === "price_up") {
    return rule.notify_on_price_up && diffPercent >= threshold;
  }

  if (event.changeType === "stock_changed") {
    return rule.notify_on_restock && !isInStock(event.previousStockStatus) && isInStock(event.currentStockStatus);
  }

  return false;
}

function buildNotificationSubject(event) {
  if (event.changeType === "price_down") {
    return `[Price Monitor] ${event.productName} が値下がりしました`;
  }

  if (event.changeType === "price_up") {
    return `[Price Monitor] ${event.productName} の価格が上がりました`;
  }

  return `[Price Monitor] ${event.productName} が再入荷しました`;
}

function buildNotificationText(event) {
  const lines = [
    `${event.productName}`,
    `変化種別: ${event.changeType}`,
    `販売元: ${event.vendorSlug}`,
    `比較URL: http://127.0.0.1:3000/products/${event.productSlug}`
  ];

  if (event.previousTotalPrice !== null && event.previousTotalPrice !== undefined) {
    lines.push(`変更前: ¥${Math.round(event.previousTotalPrice).toLocaleString("ja-JP")}`);
  }

  if (event.currentTotalPrice !== null && event.currentTotalPrice !== undefined) {
    lines.push(`変更後: ¥${Math.round(event.currentTotalPrice).toLocaleString("ja-JP")}`);
  }

  if (event.diffPercent !== null && event.diffPercent !== undefined) {
    lines.push(`変動率: ${event.diffPercent.toFixed(2)}%`);
  }

  if (event.sourceUrl) {
    lines.push(`販売元URL: ${event.sourceUrl}`);
  }

  return lines.join("\n");
}

async function queueNotificationsWithClient(client, events) {
  let queuedCount = 0;

  for (const event of events) {
    const rulesResult = await client.query(
      `
        SELECT
          ar.id::text AS alert_rule_id,
          ar.user_id::text AS user_id,
          ar.threshold_percent,
          ar.notify_on_price_down,
          ar.notify_on_price_up,
          ar.notify_on_restock,
          nc.channel_type,
          nc.destination
        FROM alert_rules ar
        JOIN users u ON u.id = ar.user_id
        JOIN notification_channels nc ON nc.user_id = ar.user_id
        WHERE ar.is_active = TRUE
          AND u.is_active = TRUE
          AND nc.is_active = TRUE
          AND nc.is_verified = TRUE
          AND (ar.product_id IS NULL OR ar.product_id = $1::uuid)
          AND (ar.vendor_id IS NULL OR ar.vendor_id = $2::uuid)
      `,
      [event.productId, event.vendorId]
    );

    for (const rule of rulesResult.rows) {
      if (!shouldQueueNotification(rule, event)) {
        continue;
      }

      const duplicateResult = await client.query(
        `
          SELECT 1
          FROM notifications
          WHERE alert_rule_id = $1::uuid
            AND price_change_event_id = $2::uuid
            AND channel_type = $3
          LIMIT 1
        `,
        [rule.alert_rule_id, event.id, rule.channel_type]
      );

      if (duplicateResult.rowCount) {
        continue;
      }

      const payload = {
        destination: rule.destination,
        subject: buildNotificationSubject(event),
        text: buildNotificationText(event),
        productSlug: event.productSlug,
        vendorSlug: event.vendorSlug,
        changeType: event.changeType
      };

      await client.query(
        `
          INSERT INTO notifications (
            user_id,
            alert_rule_id,
            price_change_event_id,
            channel_type,
            status,
            payload_json
          )
          VALUES ($1::uuid, $2::uuid, $3::uuid, $4, 'queued', $5::jsonb)
        `,
        [rule.user_id, rule.alert_rule_id, event.id, rule.channel_type, JSON.stringify(payload)]
      );

      queuedCount += 1;
    }

    await client.query(
      `
        UPDATE price_change_events
        SET is_notified = TRUE
        WHERE id = $1::uuid
      `,
      [event.id]
    );
  }

  return queuedCount;
}

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  if (!process.env.SMTP_HOST) {
    throw new Error("SMTP_HOST is not set.");
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  transporter = nodemailer.createTransport({
    pool: true,
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      : undefined
  });

  return transporter;
}

async function sendEmailNotification(payload) {
  const mailer = getTransporter();
  return mailer.sendMail({
    from: process.env.NOTIFY_FROM_EMAIL || "alerts@example.test",
    to: payload.destination,
    subject: payload.subject,
    text: payload.text
  });
}

async function sendSlackNotification(payload) {
  const webhookUrl = payload.destination || process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    throw new Error("Slack webhook destination is not set.");
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      text: payload.subject,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*${payload.subject}*\n${payload.text.replace(/\n/g, "\n")}`
          }
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`Slack webhook failed with ${response.status}`);
  }

  return {
    ok: true,
    status: response.status
  };
}

export async function queueNotificationsForEvents({ events }) {
  if (!isDatabaseConfigured()) {
    return {
      skipped: true,
      reason: "database_not_configured"
    };
  }

  if (!events?.length) {
    return {
      skipped: true,
      reason: "no_events"
    };
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const queuedCount = await queueNotificationsWithClient(client, events);

    await client.query("COMMIT");
    return {
      skipped: false,
      queuedCount
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function queueNotificationsForPendingEvents({ limit = 100 } = {}) {
  if (!isDatabaseConfigured()) {
    return {
      skipped: true,
      reason: "database_not_configured"
    };
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const eventsResult = await client.query(
      `
        SELECT
          pce.id::text AS id,
          pce.product_id::text AS product_id,
          p.slug AS product_slug,
          p.display_name AS product_name,
          pce.vendor_id::text AS vendor_id,
          v.slug AS vendor_slug,
          pce.vendor_listing_id::text AS vendor_listing_id,
          vl.source_url,
          pce.change_type,
          pce.previous_total_price,
          pce.current_total_price,
          pce.diff_amount,
          pce.diff_percent,
          previous.stock_status AS previous_stock_status,
          current.stock_status AS current_stock_status
        FROM price_change_events pce
        JOIN products p ON p.id = pce.product_id
        JOIN vendors v ON v.id = pce.vendor_id
        JOIN vendor_listings vl ON vl.id = pce.vendor_listing_id
        LEFT JOIN price_observations previous ON previous.id = pce.previous_observation_id
        JOIN price_observations current ON current.id = pce.current_observation_id
        WHERE pce.is_notified = FALSE
        ORDER BY pce.changed_at DESC
        LIMIT $1
      `,
      [limit]
    );

    const events = eventsResult.rows.map((row) => ({
      id: row.id,
      productId: row.product_id,
      productSlug: row.product_slug,
      productName: row.product_name,
      vendorId: row.vendor_id,
      vendorSlug: row.vendor_slug,
      vendorListingId: row.vendor_listing_id,
      sourceUrl: row.source_url,
      changeType: row.change_type,
      previousTotalPrice: row.previous_total_price === null ? null : Number(row.previous_total_price),
      currentTotalPrice: row.current_total_price === null ? null : Number(row.current_total_price),
      diffAmount: row.diff_amount === null ? null : Number(row.diff_amount),
      diffPercent: row.diff_percent === null ? null : Number(row.diff_percent),
      previousStockStatus: row.previous_stock_status,
      currentStockStatus: row.current_stock_status
    }));

    const queuedCount = await queueNotificationsWithClient(client, events);
    await client.query("COMMIT");
    return {
      skipped: false,
      pendingEvents: events.length,
      queuedCount
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deliverQueuedNotifications({ limit = 50, dryRun = process.env.NOTIFY_DRY_RUN === "true" } = {}) {
  if (!isDatabaseConfigured()) {
    return {
      skipped: true,
      reason: "database_not_configured"
    };
  }

  const pool = getPool();
  const client = await pool.connect();
  let sentCount = 0;
  let failedCount = 0;

  try {
    const notificationsResult = await client.query(
      `
        SELECT
          id::text AS id,
          channel_type,
          payload_json
        FROM notifications
        WHERE status = 'queued'
        ORDER BY created_at ASC
        LIMIT $1
      `,
      [limit]
    );

    for (const notification of notificationsResult.rows) {
      const payload = notification.payload_json || {};

      try {
        if (!dryRun) {
          if (notification.channel_type === "email") {
            await sendEmailNotification(payload);
          } else if (notification.channel_type === "slack") {
            await sendSlackNotification(payload);
          } else {
            throw new Error(`Unsupported notification channel: ${notification.channel_type}`);
          }
        }

        await client.query(
          `
            UPDATE notifications
            SET
              status = 'sent',
              sent_at = NOW()
            WHERE id = $1::uuid
          `,
          [notification.id]
        );
        sentCount += 1;
      } catch (error) {
        await client.query(
          `
            UPDATE notifications
            SET
              status = 'failed',
              payload_json = jsonb_set(
                COALESCE(payload_json, '{}'::jsonb),
                '{error}',
                to_jsonb($2::text),
                true
              )
            WHERE id = $1::uuid
          `,
          [notification.id, error.message]
        );
        failedCount += 1;
      }
    }

    return {
      skipped: false,
      dryRun,
      sentCount,
      failedCount
    };
  } finally {
    client.release();
  }
}
