import { createHash } from "node:crypto";
import { getPool, isDatabaseConfigured } from "../lib/db.mjs";

function createUrlHash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function toVendorSlug(vendor) {
  return vendor.vendorSlug || vendor.slug || vendor.id;
}

function buildFailureLookup(scrapeFailures) {
  return new Map(
    (scrapeFailures || []).map((failure) => [`${failure.vendorId}::${failure.sourceUrl}`, failure])
  );
}

function buildSuccessLookup(scrapeResults) {
  return new Map(
    (scrapeResults || []).map((result) => [`${result.vendorId}::${result.sourceUrl}`, result])
  );
}

function buildJobStatus({ successCount, failureCount }) {
  if (successCount > 0 && failureCount > 0) {
    return "partial";
  }

  if (successCount === 0 && failureCount > 0) {
    return "failed";
  }

  return "completed";
}

function buildSummaryJson({ vendor, successCount, failureCount, scrapeResults, scrapeFailures }) {
  const engines = {};

  for (const entry of scrapeResults || []) {
    const engine = entry.metadata?.engine || "unknown";
    engines[engine] = (engines[engine] || 0) + 1;
  }

  for (const entry of scrapeFailures || []) {
    const engine = entry.engine || "unknown";
    engines[engine] = (engines[engine] || 0) + 1;
  }

  return {
    vendorId: vendor.id,
    vendorSlug: toVendorSlug(vendor),
    successCount,
    failureCount,
    engines,
    failureMessages: (scrapeFailures || []).map((failure) => ({
      sourceUrl: failure.sourceUrl,
      message: failure.message
    }))
  };
}

async function resolveVendorId(client, vendorSlug) {
  const result = await client.query(
    "SELECT id::text AS id FROM vendors WHERE slug = $1",
    [vendorSlug]
  );

  return result.rowCount ? result.rows[0].id : null;
}

async function resolveListingId(client, vendorId, sourceUrl) {
  const result = await client.query(
    `
      SELECT id::text AS id
      FROM vendor_listings
      WHERE vendor_id = $1::uuid
        AND source_url_hash = $2
      LIMIT 1
    `,
    [vendorId, createUrlHash(sourceUrl)]
  );

  return result.rowCount ? result.rows[0].id : null;
}

export async function persistCrawlRuns({
  config,
  startedAt,
  finishedAt,
  scrapeResults,
  scrapeFailures
}) {
  if (!isDatabaseConfigured()) {
    return {
      skipped: true,
      reason: "database_not_configured"
    };
  }

  const failureLookup = buildFailureLookup(scrapeFailures);
  const successLookup = buildSuccessLookup(scrapeResults);
  const pool = getPool();
  const client = await pool.connect();
  let insertedJobs = 0;
  let insertedItems = 0;
  let skippedVendors = 0;

  try {
    await client.query("BEGIN");

    for (const vendor of config.vendors?.filter((entry) => entry.enabled) || []) {
      const vendorSlug = toVendorSlug(vendor);
      const vendorId = await resolveVendorId(client, vendorSlug);

      if (!vendorId) {
        skippedVendors += 1;
        continue;
      }

      const vendorResults = (scrapeResults || []).filter((entry) => entry.vendorId === vendor.id);
      const vendorFailures = (scrapeFailures || []).filter((entry) => entry.vendorId === vendor.id);
      const requestedCount = vendor.products?.length || 0;
      const successCount = vendorResults.length;
      const failureCount = vendorFailures.length;
      const status = buildJobStatus({ successCount, failureCount });
      const summaryJson = buildSummaryJson({
        vendor,
        successCount,
        failureCount,
        scrapeResults: vendorResults,
        scrapeFailures: vendorFailures
      });

      const jobResult = await client.query(
        `
          INSERT INTO crawl_jobs (
            vendor_id,
            run_type,
            status,
            started_at,
            finished_at,
            requested_count,
            success_count,
            failure_count,
            summary_json
          )
          VALUES ($1::uuid, 'daily-price-job', $2, $3, $4, $5, $6, $7, $8::jsonb)
          RETURNING id::text AS id
        `,
        [
          vendorId,
          status,
          startedAt,
          finishedAt,
          requestedCount,
          successCount,
          failureCount,
          JSON.stringify(summaryJson)
        ]
      );

      insertedJobs += 1;
      const crawlJobId = jobResult.rows[0].id;

      for (const product of vendor.products || []) {
        const key = `${vendor.id}::${product.url}`;
        const success = successLookup.get(key);
        const failure = failureLookup.get(key);
        const statusValue = success ? "completed" : "failed";
        const listingId = await resolveListingId(client, vendorId, product.url);

        await client.query(
          `
            INSERT INTO crawl_job_items (
              crawl_job_id,
              vendor_listing_id,
              source_url,
              status,
              http_status,
              error_code,
              error_message,
              raw_response,
              created_at,
              finished_at
            )
            VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
          `,
          [
            crawlJobId,
            listingId,
            product.url,
            statusValue,
            success?.metadata?.statusCode || null,
            failure ? "SCRAPE_FAILED" : null,
            failure?.message || null,
            JSON.stringify({
              productId: product.productId,
              productSlug: product.productSlug || null,
              productName: product.productName,
              engine: success?.metadata?.engine || failure?.engine || vendor.engine || null,
              metadata: success?.metadata || null,
              extracted: success?.extracted || null
            }),
            startedAt,
            finishedAt
          ]
        );

        insertedItems += 1;
      }
    }

    await client.query("COMMIT");
    return {
      skipped: false,
      insertedJobs,
      insertedItems,
      skippedVendors
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
