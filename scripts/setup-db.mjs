import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { closePool, getPool, isDatabaseConfigured } from "../src/lib/db.mjs";
import { createPriceChangeEvent } from "../src/pricing/diff.mjs";
import { getSiteSnapshot } from "../src/preview/mock-data.mjs";

function toObservedAt(value) {
  if (!value) {
    return new Date().toISOString();
  }

  return `${value.replace(" ", "T")}:00+09:00`;
}

function toHistoryObservedAt(dateLabel, updatedAt) {
  const [month, day] = dateLabel.split("-").map(Number);
  const timePart = updatedAt?.split(" ")[1] || "08:00";
  return `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${timePart}:00+09:00`;
}

function createUrlHash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function buildOfferHistory(product, offer) {
  const history = product.priceHistory || [];
  if (!history.length) {
    return [
      {
        observedAt: toObservedAt(offer.updatedAt),
        itemPrice: offer.itemPrice,
        shippingPrice: offer.shippingPrice
      }
    ];
  }

  const baseReference = history.at(-1)?.total ?? offer.totalPrice;
  const delta = offer.totalPrice - baseReference;

  return history.map((entry) => {
    const totalPrice = Math.max(entry.total + delta, offer.shippingPrice || 0);
    return {
      observedAt: toHistoryObservedAt(entry.date, offer.updatedAt),
      itemPrice: totalPrice - (offer.shippingPrice || 0),
      shippingPrice: offer.shippingPrice
    };
  });
}

if (!isDatabaseConfigured()) {
  console.error("DATABASE_URL or PG* variables are not configured.");
  process.exit(1);
}

const pool = getPool();
const client = await pool.connect();

try {
  await client.query("DROP SCHEMA IF EXISTS public CASCADE");
  await client.query("CREATE SCHEMA public");
  await client.query("CREATE EXTENSION IF NOT EXISTS pgcrypto");
  const schemaSql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
  await client.query(schemaSql);

  const snapshot = getSiteSnapshot();

  await client.query("BEGIN");
  await client.query(`
    TRUNCATE TABLE
      price_observations,
      vendor_listings,
      product_category_links,
      products,
      product_categories,
      vendors
    RESTART IDENTITY CASCADE
  `);

  const categoryIdBySlug = new Map();
  for (const category of snapshot.categories) {
    const result = await client.query(
      `
        INSERT INTO product_categories (slug, short_label, name, description_text, sort_order)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `,
      [category.slug, category.shortLabel, category.label, category.description, category.sortOrder]
    );
    categoryIdBySlug.set(category.slug, result.rows[0].id);
  }

  const vendorIdBySlug = new Map();
  for (const vendor of snapshot.vendors) {
    const result = await client.query(
      `
        INSERT INTO vendors (slug, display_name, homepage_url, country_code, shipping_policy_text)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
      `,
      [
        vendor.slug,
        vendor.name,
        vendor.homepageUrl || `https://${vendor.slug}.example.test`,
        vendor.country,
        vendor.shippingPolicy
      ]
    );
    vendorIdBySlug.set(vendor.slug, result.rows[0].id);
  }

  const productIdBySlug = new Map();
  for (const product of snapshot.products) {
    const result = await client.query(
      `
        INSERT INTO products (
          slug,
          generic_name,
          brand_name,
          display_name,
          summary_text,
          dosage_form,
          strength_text,
          package_size_text,
          warning_text,
          primary_image_url,
          compliance_status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'approved')
        RETURNING id
      `,
      [
        product.slug,
        product.genericName,
        product.brandName,
        product.name,
        product.summary,
        product.dosageForm,
        product.strength,
        product.packageSize,
        product.warning,
        product.imageUrl
      ]
    );

    const productId = result.rows[0].id;
    productIdBySlug.set(product.slug, productId);

    await client.query(
      `
        INSERT INTO product_category_links (product_id, category_id)
        VALUES ($1, $2)
      `,
      [productId, categoryIdBySlug.get(product.categorySlug)]
    );

    const aliasCandidates = [
      product.slug,
      product.slug.split("-").slice(0, 1).join(""),
      product.brandName
    ].filter(Boolean);

    for (const aliasText of [...new Set(aliasCandidates)]) {
      await client.query(
        `
          INSERT INTO product_aliases (product_id, alias_text, alias_type)
          VALUES ($1, $2, $3)
          ON CONFLICT DO NOTHING
        `,
        [productId, aliasText, aliasText === product.brandName ? "brand" : "search"]
      );
    }

    for (const offer of product.offers) {
      const vendor = snapshot.vendors.find((entry) => entry.id === offer.vendorId);
      const vendorId = vendorIdBySlug.get(vendor.slug);
      const listingResult = await client.query(
        `
          INSERT INTO vendor_listings (
            vendor_id,
            product_id,
            source_url,
            source_url_hash,
            source_product_name,
            package_size_text,
            currency_code,
            matching_status
          )
          VALUES ($1, $2, $3, $4, $5, $6, 'JPY', 'matched')
          RETURNING id
        `,
        [
          vendorId,
          productId,
          offer.sourceUrl,
          createUrlHash(offer.sourceUrl),
          offer.sourceProductName || product.name,
          offer.listedPackageText || product.packageSize
        ]
      );

      if (offer.itemPrice === null || offer.itemPrice === undefined) {
        continue;
      }

      const offerHistory = buildOfferHistory(product, offer);
      const insertedObservations = [];
      for (const historyEntry of offerHistory) {
        const observationResult = await client.query(
          `
            INSERT INTO price_observations (
              product_id,
              vendor_id,
              vendor_listing_id,
              observed_at,
              currency_code,
              item_price,
              shipping_price,
              stock_status,
              dispatch_eta_text,
              package_size_text,
              extracted_payload,
              source_updated_text
            )
            VALUES ($1, $2, $3, $4, 'JPY', $5, $6, $7, $8, $9, $10::jsonb, $11)
            RETURNING id
          `,
          [
            productId,
            vendorId,
            listingResult.rows[0].id,
            historyEntry.observedAt,
            historyEntry.itemPrice,
            historyEntry.shippingPrice,
            offer.stockStatus,
            offer.eta,
            product.packageSize,
            JSON.stringify({
              seed: true,
              badges: offer.badges,
              primaryImageUrl: product.imageUrl,
              productSummary: product.summary,
              listedStrengthText: offer.listedStrengthText || null,
              listedPackageText: offer.listedPackageText || product.packageSize || null,
              comparisonStatus: offer.comparisonStatus || null,
              comparisonNote: offer.comparisonNote || null
            }),
            historyEntry.observedAt.slice(0, 16).replace("T", " ")
          ]
        );

        insertedObservations.push({
          id: observationResult.rows[0]?.id,
          observedAt: historyEntry.observedAt,
          itemPrice: historyEntry.itemPrice,
          shippingPrice: historyEntry.shippingPrice,
          totalPrice: historyEntry.itemPrice + (historyEntry.shippingPrice || 0),
          stockStatus: offer.stockStatus
        });
      }

      for (let index = 0; index < insertedObservations.length; index += 1) {
        const currentObservation = insertedObservations[index];
        const previousObservation = index > 0 ? insertedObservations[index - 1] : null;
        const event = createPriceChangeEvent(previousObservation, currentObservation);

        if (!event) {
          continue;
        }

        await client.query(
          `
            INSERT INTO price_change_events (
              product_id,
              vendor_id,
              vendor_listing_id,
              previous_observation_id,
              current_observation_id,
              changed_at,
              change_type,
              previous_total_price,
              current_total_price,
              diff_amount,
              diff_percent
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          `,
          [
            productId,
            vendorId,
            listingResult.rows[0].id,
            previousObservation?.id || null,
            currentObservation.id,
            currentObservation.observedAt,
            event.changeType,
            event.previousTotalPrice,
            event.currentTotalPrice,
            event.diffAmount,
            event.diffPercent
          ]
        );
      }
    }
  }

  const userResult = await client.query(
    `
      INSERT INTO users (email, display_name, role)
      VALUES ($1, $2, 'admin')
      RETURNING id
    `,
    ["demo-alerts@example.test", "Demo Alerts"]
  );
  const demoUserId = userResult.rows[0].id;

  await client.query(
    `
      INSERT INTO notification_channels (user_id, channel_type, destination, is_verified, is_active)
      VALUES
        ($1, 'email', 'demo-alerts@example.test', TRUE, TRUE),
        ($1, 'slack', 'https://hooks.slack.com/services/T000/B000/PLACEHOLDER', TRUE, TRUE)
    `,
    [demoUserId]
  );

  await client.query(
    `
      INSERT INTO alert_rules (
        user_id,
        product_id,
        threshold_percent,
        notify_on_price_down,
        notify_on_price_up,
        notify_on_restock,
        is_active
      )
      VALUES
        ($1, $2, 1, TRUE, FALSE, TRUE, TRUE),
        ($1, $3, 1, TRUE, FALSE, TRUE, TRUE)
    `,
    [
      demoUserId,
      productIdBySlug.get("tadalafil-20mg-20-tabs"),
      productIdBySlug.get("finasteride-1mg-30-tabs")
    ]
  );

  await client.query("COMMIT");
  console.log(`Database ready with ${snapshot.categories.length} categories and ${snapshot.products.length} products.`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error);
  process.exitCode = 1;
} finally {
  client.release();
  await closePool();
}
