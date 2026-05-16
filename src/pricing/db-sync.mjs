import { createHash } from "node:crypto";
import { getPool, isDatabaseConfigured } from "../lib/db.mjs";
import { createPriceChangeEvent } from "./diff.mjs";

function createUrlHash(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function buildTargetLookup(config) {
  const bySourceUrl = new Map();
  const byProductId = new Map();

  for (const vendor of config.vendors || []) {
    const vendorSlug = vendor.vendorSlug || vendor.slug || vendor.id;
    for (const product of vendor.products || []) {
      const target = {
        vendorSlug,
        productSlug: product.productSlug || product.slug || product.productId,
        vendorSku: product.vendorSku || null,
        sourceUrl: product.url
      };

      if (product.url) {
        bySourceUrl.set(`${vendor.id}::${product.url}`, target);
      }

      if (product.productId) {
        byProductId.set(`${vendor.id}::${product.productId}`, target);
      }
    }
  }

  return {
    bySourceUrl,
    byProductId
  };
}

export function resolveTarget(lookup, observation) {
  return (
    lookup.byProductId.get(`${observation.vendorId}::${observation.productId}`) ||
    lookup.bySourceUrl.get(`${observation.vendorId}::${observation.sourceUrl}`) ||
    null
  );
}

export async function persistScrapeRun({
  config,
  observations,
  scrapeResults
}) {
  if (!isDatabaseConfigured()) {
    return {
      skipped: true,
      reason: "database_not_configured"
    };
  }

  const lookup = buildTargetLookup(config);
  const scrapeResultByKey = new Map(
    (scrapeResults || []).map((result) => [`${result.vendorId}::${result.sourceUrl}`, result])
  );

  const pool = getPool();
  const client = await pool.connect();
  let insertedObservations = 0;
  let updatedProducts = 0;
  let upsertedListings = 0;
  let skipped = 0;
  const events = [];

  try {
    await client.query("BEGIN");

    for (const observation of observations || []) {
      const target = resolveTarget(lookup, observation);
      if (!target?.vendorSlug || !target?.productSlug) {
        skipped += 1;
        continue;
      }

      const vendorResult = await client.query(
        "SELECT id FROM vendors WHERE slug = $1",
        [target.vendorSlug]
      );
      const productResult = await client.query(
        "SELECT id FROM products WHERE slug = $1",
        [target.productSlug]
      );

      if (!vendorResult.rowCount || !productResult.rowCount) {
        skipped += 1;
        continue;
      }

      const vendorId = vendorResult.rows[0].id;
      const productId = productResult.rows[0].id;
      const sourceUrlHash = createUrlHash(observation.sourceUrl);
      const listingResult = await client.query(
        `
          INSERT INTO vendor_listings (
            vendor_id,
            product_id,
            source_url,
            source_url_hash,
            vendor_sku,
            source_product_name,
            package_size_text,
            currency_code,
            matching_status,
            updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'matched', NOW())
          ON CONFLICT (vendor_id, product_id, source_url_hash)
          DO UPDATE SET
            product_id = EXCLUDED.product_id,
            vendor_sku = COALESCE(EXCLUDED.vendor_sku, vendor_listings.vendor_sku),
            source_product_name = EXCLUDED.source_product_name,
            package_size_text = COALESCE(EXCLUDED.package_size_text, vendor_listings.package_size_text),
            currency_code = EXCLUDED.currency_code,
            matching_status = 'matched',
            updated_at = NOW()
          RETURNING id
        `,
        [
          vendorId,
          productId,
          observation.sourceUrl,
          sourceUrlHash,
          observation.vendorSku,
          observation.productName,
          observation.packageSize,
          observation.currencyCode
        ]
      );

      upsertedListings += 1;
      const listingId = listingResult.rows[0].id;
      const previousObservationResult = await client.query(
        `
          SELECT
            id::text AS id,
            item_price,
            shipping_price,
            total_price,
            stock_status
          FROM price_observations
          WHERE vendor_listing_id = $1
          ORDER BY observed_at DESC
          LIMIT 1
        `,
        [listingId]
      );
      const previousObservation = previousObservationResult.rowCount
        ? {
            id: previousObservationResult.rows[0].id,
            itemPrice: Number(previousObservationResult.rows[0].item_price),
            shippingPrice: Number(previousObservationResult.rows[0].shipping_price || 0),
            totalPrice: Number(previousObservationResult.rows[0].total_price),
            stockStatus: previousObservationResult.rows[0].stock_status
          }
        : null;

      const observationInsertResult = await client.query(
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
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)
          RETURNING id::text AS id
        `,
        [
          productId,
          vendorId,
          listingId,
          observation.observedAt,
          observation.currencyCode,
          observation.itemPrice,
          observation.shippingPrice,
          observation.stockStatus,
          observation.dispatchEta,
          observation.packageSize,
          JSON.stringify(observation.extractedPayload || {}),
          observation.sourceUpdatedText
        ]
      );

      insertedObservations += 1;
      const persistedObservationId = observationInsertResult.rows[0].id;
      const nextEvent = createPriceChangeEvent(previousObservation, {
        itemPrice: observation.itemPrice,
        shippingPrice: observation.shippingPrice,
        totalPrice: observation.totalPrice,
        stockStatus: observation.stockStatus
      });

      if (nextEvent) {
        const eventInsertResult = await client.query(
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
            RETURNING id::text AS id
          `,
          [
            productId,
            vendorId,
            listingId,
            previousObservation?.id || null,
            persistedObservationId,
            observation.observedAt,
            nextEvent.changeType,
            nextEvent.previousTotalPrice,
            nextEvent.currentTotalPrice,
            nextEvent.diffAmount,
            nextEvent.diffPercent
          ]
        );

        events.push({
          id: eventInsertResult.rows[0].id,
          productId,
          productSlug: target.productSlug,
          productName: observation.productName,
          vendorId,
          vendorSlug: target.vendorSlug,
          vendorListingId: listingId,
          sourceUrl: observation.sourceUrl,
          previousStockStatus: previousObservation?.stockStatus || null,
          currentStockStatus: observation.stockStatus,
          ...nextEvent
        });
      }

      const scrapeResult = scrapeResultByKey.get(`${observation.vendorId}::${observation.sourceUrl}`);
      const nextSummary = observation.productSummary || scrapeResult?.productSummary || null;
      const nextImage = observation.primaryImageUrl || scrapeResult?.primaryImageUrl || null;

      if (nextSummary || nextImage) {
        await client.query(
          `
            UPDATE products
            SET
              summary_text = COALESCE($2, summary_text),
              primary_image_url = COALESCE($3, primary_image_url),
              updated_at = NOW()
            WHERE id = $1
          `,
          [productId, nextSummary, nextImage]
        );
        updatedProducts += 1;
      }
    }

    await client.query("COMMIT");
    return {
      skipped: false,
      insertedObservations,
      updatedProducts,
      upsertedListings,
      insertedEvents: events.length,
      events
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
