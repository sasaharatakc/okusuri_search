import {
  getAdminSummary as getFallbackAdminSummary,
  getCrawlJobById as getFallbackCrawlJobById,
  getCrawlJobItems as getFallbackCrawlJobItems,
  getCrawlJobs as getFallbackCrawlJobs,
  getMatchingQueue as getFallbackMatchingQueue,
  getPriceEvents as getFallbackPriceEvents
} from "../preview/mock-data.mjs";
import { isConnectionError, isDatabaseConfigured, query } from "../lib/db.mjs";

function toNumber(value) {
  return value === null || value === undefined ? null : Number(value);
}

function toIso(value) {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function summarizeEngines(summaryJson = {}) {
  const engines = summaryJson.engines || {};
  const parts = Object.entries(engines).map(([engine, count]) => `${engine} x${count}`);
  return parts.length ? parts.join(", ") : "未記録";
}

function mapDbCrawlJobRow(row) {
  const summaryJson = row.summary_json || {};

  return {
    id: row.id,
    vendorId: row.vendor_id,
    vendorSlug: row.vendor_slug,
    vendorName: row.vendor_name,
    runType: row.run_type,
    status: row.status,
    startedAt: toIso(row.started_at),
    finishedAt: toIso(row.finished_at),
    requestedCount: Number(row.requested_count || 0),
    successCount: Number(row.success_count || 0),
    failureCount: Number(row.failure_count || 0),
    engineSummary: summarizeEngines(summaryJson),
    summaryJson
  };
}

function mapDbPriceEventRow(row) {
  return {
    id: row.id,
    changedAt: toIso(row.changed_at),
    productId: row.product_id,
    productSlug: row.product_slug,
    productName: row.product_name,
    vendorId: row.vendor_id,
    vendorSlug: row.vendor_slug,
    vendorName: row.vendor_name,
    changeType: row.change_type,
    previousTotalPrice: toNumber(row.previous_total_price),
    currentTotalPrice: toNumber(row.current_total_price),
    diffAmount: toNumber(row.diff_amount),
    diffPercent: toNumber(row.diff_percent),
    isNotified: row.is_notified
  };
}

function mapDbMatchingQueueRow(row) {
  return {
    id: row.id,
    sourceName: row.source_product_name,
    suggestedProduct: row.suggested_product_name,
    vendorId: row.vendor_id,
    vendorSlug: row.vendor_slug,
    vendorName: row.vendor_name,
    confidence: toNumber(row.confidence_score)
  };
}

function mapDbCrawlJobItemRow(row) {
  const rawResponse = row.raw_response || {};

  return {
    id: row.id,
    sourceUrl: row.source_url,
    status: row.status,
    httpStatus: row.http_status,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    finishedAt: toIso(row.finished_at),
    vendorListingId: row.vendor_listing_id,
    productSlug: row.product_slug,
    productName: row.product_name,
    sourceProductName: rawResponse.productName || rawResponse.productName || rawResponse.sourceProductName || null,
    engine: rawResponse.engine || null,
    rawResponse
  };
}

async function withFallback(work, fallback) {
  if (!isDatabaseConfigured()) {
    return {
      data: await fallback(),
      dataSource: "fallback"
    };
  }

  try {
    return {
      data: await work(),
      dataSource: "database"
    };
  } catch (error) {
    if (!isConnectionError(error)) {
      throw error;
    }

    return {
      data: await fallback(),
      dataSource: "fallback"
    };
  }
}

async function getAdminSummaryFromDb() {
  const result = await query(
    `
      SELECT
        (SELECT COUNT(*)::int FROM products WHERE is_active = TRUE) AS products,
        (SELECT COUNT(*)::int FROM vendors WHERE is_active = TRUE) AS vendors,
        (SELECT COUNT(*)::int FROM crawl_jobs WHERE status = 'completed') AS completed_jobs,
        (SELECT COUNT(*)::int FROM crawl_jobs WHERE status = 'running') AS running_jobs,
        (SELECT COUNT(*)::int FROM matching_queue WHERE status = 'pending') AS pending_matches,
        (SELECT COUNT(*)::int FROM price_change_events) AS price_events,
        (SELECT COUNT(*)::int FROM compliance_reviews WHERE status = 'pending') AS compliance_queue
    `
  );

  const row = result.rows[0];
  return {
    products: row.products,
    vendors: row.vendors,
    completedJobs: row.completed_jobs,
    runningJobs: row.running_jobs,
    pendingMatches: row.pending_matches,
    priceEvents: row.price_events,
    complianceQueue: row.compliance_queue
  };
}

async function listCrawlJobsFromDb({ limit = 50 } = {}) {
  const result = await query(
    `
      SELECT
        cj.id::text AS id,
        cj.vendor_id::text AS vendor_id,
        v.slug AS vendor_slug,
        v.display_name AS vendor_name,
        cj.run_type,
        cj.status,
        cj.started_at,
        cj.finished_at,
        cj.requested_count,
        cj.success_count,
        cj.failure_count,
        cj.summary_json
      FROM crawl_jobs cj
      LEFT JOIN vendors v ON v.id = cj.vendor_id
      ORDER BY cj.started_at DESC
      LIMIT $1
    `,
    [limit]
  );

  return result.rows.map(mapDbCrawlJobRow);
}

async function getCrawlJobFromDb(id) {
  const result = await query(
    `
      SELECT
        cj.id::text AS id,
        cj.vendor_id::text AS vendor_id,
        v.slug AS vendor_slug,
        v.display_name AS vendor_name,
        cj.run_type,
        cj.status,
        cj.started_at,
        cj.finished_at,
        cj.requested_count,
        cj.success_count,
        cj.failure_count,
        cj.summary_json
      FROM crawl_jobs cj
      LEFT JOIN vendors v ON v.id = cj.vendor_id
      WHERE cj.id = $1::uuid
      LIMIT 1
    `,
    [id]
  );

  return result.rowCount ? mapDbCrawlJobRow(result.rows[0]) : null;
}

async function listCrawlJobItemsFromDb(id) {
  const result = await query(
    `
      SELECT
        cji.id::text AS id,
        cji.vendor_listing_id::text AS vendor_listing_id,
        cji.source_url,
        cji.status,
        cji.http_status,
        cji.error_code,
        cji.error_message,
        cji.raw_response,
        cji.finished_at,
        p.slug AS product_slug,
        p.display_name AS product_name
      FROM crawl_job_items cji
      LEFT JOIN vendor_listings vl ON vl.id = cji.vendor_listing_id
      LEFT JOIN products p ON p.id = vl.product_id
      WHERE cji.crawl_job_id = $1::uuid
      ORDER BY cji.created_at ASC, cji.source_url ASC
    `,
    [id]
  );

  return result.rows.map(mapDbCrawlJobItemRow);
}

async function listPriceEventsFromDb({ limit = 100 } = {}) {
  const result = await query(
    `
      SELECT
        pce.id::text AS id,
        pce.changed_at,
        pce.product_id::text AS product_id,
        p.slug AS product_slug,
        p.display_name AS product_name,
        pce.vendor_id::text AS vendor_id,
        v.slug AS vendor_slug,
        v.display_name AS vendor_name,
        pce.change_type,
        pce.previous_total_price,
        pce.current_total_price,
        pce.diff_amount,
        pce.diff_percent,
        pce.is_notified
      FROM price_change_events pce
      JOIN products p ON p.id = pce.product_id
      JOIN vendors v ON v.id = pce.vendor_id
      ORDER BY pce.changed_at DESC
      LIMIT $1
    `,
    [limit]
  );

  return result.rows.map(mapDbPriceEventRow);
}

async function listMatchingQueueFromDb({ limit = 10 } = {}) {
  const result = await query(
    `
      SELECT
        mq.id::text AS id,
        vl.source_product_name,
        p.display_name AS suggested_product_name,
        v.id::text AS vendor_id,
        v.slug AS vendor_slug,
        v.display_name AS vendor_name,
        mq.confidence_score
      FROM matching_queue mq
      JOIN vendor_listings vl ON vl.id = mq.vendor_listing_id
      JOIN vendors v ON v.id = vl.vendor_id
      LEFT JOIN products p ON p.id = mq.suggested_product_id
      WHERE mq.status = 'pending'
      ORDER BY mq.confidence_score DESC, mq.id DESC
      LIMIT $1
    `,
    [limit]
  );

  return result.rows.map(mapDbMatchingQueueRow);
}

export async function getAdminDashboardData() {
  const result = await withFallback(
    async () => {
      const [summary, recentCrawlJobs, recentPriceEvents, matchingQueue] = await Promise.all([
        getAdminSummaryFromDb(),
        listCrawlJobsFromDb({ limit: 6 }),
        listPriceEventsFromDb({ limit: 8 }),
        listMatchingQueueFromDb({ limit: 6 })
      ]);

      return {
        summary,
        recentCrawlJobs,
        recentPriceEvents,
        matchingQueue
      };
    },
    async () => ({
      summary: getFallbackAdminSummary(),
      recentCrawlJobs: getFallbackCrawlJobs().slice(0, 6),
      recentPriceEvents: getFallbackPriceEvents().slice(0, 8).map((event) => ({
        id: event.id,
        changedAt: event.changedAt,
        productSlug: event.productSlug,
        productName: event.productName,
        vendorId: event.vendorId,
        vendorSlug: event.vendor.slug,
        vendorName: event.vendor.name,
        changeType: event.type,
        previousTotalPrice: event.previousTotal,
        currentTotalPrice: event.currentTotal,
        diffAmount: event.currentTotal - (event.previousTotal ?? event.currentTotal),
        diffPercent: event.diffPercent,
        isNotified: event.notified
      })),
      matchingQueue: getFallbackMatchingQueue().slice(0, 6).map((item) => ({
        id: item.id,
        sourceName: item.sourceName,
        suggestedProduct: item.suggestedProduct,
        vendorId: item.vendorId,
        vendorSlug: item.vendor.slug,
        vendorName: item.vendor.name,
        confidence: item.confidence
      }))
    })
  );

  return {
    ...result.data,
    dataSource: result.dataSource
  };
}

export async function getAdminDashboardApiPayload() {
  const data = await getAdminDashboardData();

  return {
    capturedAt: new Date().toISOString(),
    dataSource: data.dataSource,
    summary: data.summary,
    recentCrawlJobs: data.recentCrawlJobs,
    recentPriceEvents: data.recentPriceEvents,
    matchingQueue: data.matchingQueue
  };
}

export async function getAdminCrawlJobsData() {
  const result = await withFallback(
    async () => listCrawlJobsFromDb({ limit: 100 }),
    async () => getFallbackCrawlJobs()
  );

  const jobs = result.data.map((job) => ({
    id: job.id,
    vendorId: job.vendorId,
    vendorSlug: job.vendorSlug || job.vendor?.slug || null,
    vendorName: job.vendorName || job.vendor?.name || "Unassigned",
    runType: job.runType,
    status: job.status,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt,
    requestedCount: job.requestedCount,
    successCount: job.successCount,
    failureCount: job.failureCount,
    engineSummary: job.engineSummary || job.engine || "未記録"
  }));

  return {
    jobs,
    dataSource: result.dataSource
  };
}

export async function getAdminCrawlJobDetailData(id) {
  if (!isDatabaseConfigured()) {
    const job = getFallbackCrawlJobById(id);
    if (!job) {
      return null;
    }

    return {
      dataSource: "fallback",
      job: {
        id: job.id,
        vendorId: job.vendorId,
        vendorSlug: job.vendor.slug,
        vendorName: job.vendor.name,
        runType: job.runType,
        status: job.status,
        startedAt: job.startedAt,
        finishedAt: job.finishedAt,
        requestedCount: job.requestedCount,
        successCount: job.successCount,
        failureCount: job.failureCount,
        engineSummary: job.engine
      },
      items: getFallbackCrawlJobItems(id)
    };
  }

  try {
    const [job, items] = await Promise.all([
      getCrawlJobFromDb(id),
      listCrawlJobItemsFromDb(id)
    ]);

    if (!job) {
      return null;
    }

    return {
      dataSource: "database",
      job,
      items
    };
  } catch (error) {
    if (!isConnectionError(error)) {
      throw error;
    }

    const job = getFallbackCrawlJobById(id);
    if (!job) {
      return null;
    }

    return {
      dataSource: "fallback",
      job: {
        id: job.id,
        vendorId: job.vendorId,
        vendorSlug: job.vendor.slug,
        vendorName: job.vendor.name,
        runType: job.runType,
        status: job.status,
        startedAt: job.startedAt,
        finishedAt: job.finishedAt,
        requestedCount: job.requestedCount,
        successCount: job.successCount,
        failureCount: job.failureCount,
        engineSummary: job.engine
      },
      items: getFallbackCrawlJobItems(id)
    };
  }
}

export async function getAdminPriceEventsData() {
  const result = await withFallback(
    async () => listPriceEventsFromDb({ limit: 200 }),
    async () => getFallbackPriceEvents().map((event) => ({
      id: event.id,
      changedAt: event.changedAt,
      productSlug: event.productSlug,
      productName: event.productName,
      vendorId: event.vendorId,
      vendorSlug: event.vendor.slug,
      vendorName: event.vendor.name,
      changeType: event.type,
      previousTotalPrice: event.previousTotal,
      currentTotalPrice: event.currentTotal,
      diffAmount: event.currentTotal - (event.previousTotal ?? event.currentTotal),
      diffPercent: event.diffPercent,
      isNotified: event.notified
    }))
  );

  return {
    events: result.data,
    dataSource: result.dataSource
  };
}
