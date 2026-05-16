import path from "node:path";
import { readFile } from "node:fs/promises";
import { computeTotal, diffObservations, normalizeNumber } from "./diff.mjs";
import { selectPrimaryImageUrl } from "./media.mjs";
import { enrichExtractionWithPackageOffers, selectComparablePackageOffer } from "./package-offers.mjs";
import { readJson, writeJson } from "./storage.mjs";

export async function loadVendorConfig(configPath) {
  const raw = await readFile(configPath, "utf8");
  return JSON.parse(raw);
}

function mergeOfferMeta(extracted, vendor, product) {
  const offerMeta = {
    ...(vendor.offerMeta || {}),
    ...(product.offerMeta || {})
  };

  if (!Object.keys(offerMeta).length) {
    return extracted;
  }

  const merged = {
    ...extracted
  };

  if (Array.isArray(offerMeta.badges) && offerMeta.badges.length) {
    merged.badges = [
      ...new Set([
        ...(Array.isArray(extracted.badges) ? extracted.badges : []),
        ...offerMeta.badges.filter((value) => typeof value === "string" && value.trim())
      ])
    ];
  }

  for (const fieldName of [
    "comparisonStatus",
    "comparisonNote",
    "listedStrengthText",
    "listedPackageText"
  ]) {
    if (!merged[fieldName] && offerMeta[fieldName]) {
      merged[fieldName] = offerMeta[fieldName];
    }
  }

  return merged;
}

function deriveShippingAmount(extracted, vendor, product) {
  const explicitShipping = normalizeNumber(extracted.shippingAmount);
  if (explicitShipping !== null) {
    return explicitShipping;
  }

  const shippingRules = product.shippingRules || vendor.shippingRules || null;
  if (!shippingRules?.mode) {
    return null;
  }

  const effectivePrice = normalizeNumber(
    extracted.priceAmount
      ?? extracted.selectedPackageOffer?.totalPrice
      ?? extracted.bestPackageOffer?.totalPrice
  );

  if (shippingRules.mode === "fixed") {
    return normalizeNumber(shippingRules.amount ?? 0) ?? 0;
  }

  if (shippingRules.mode === "free") {
    return 0;
  }

  if (shippingRules.mode === "threshold-free") {
    const threshold = normalizeNumber(shippingRules.threshold);
    const flatAmount = normalizeNumber(shippingRules.flatAmount ?? shippingRules.amount ?? 0) ?? 0;

    if (effectivePrice !== null && threshold !== null && effectivePrice >= threshold) {
      return 0;
    }

    return flatAmount;
  }

  return null;
}

export function normalizeObservation({ vendor, product, extracted, metadata, observedAt }) {
  const currency = extracted.priceCurrency || vendor.currency || "JPY";
  const itemPrice = normalizeNumber(extracted.priceAmount);
  const shippingPrice = deriveShippingAmount(extracted, vendor, product);

  if (itemPrice === null) {
    throw new Error(`Missing priceAmount for ${product.url}`);
  }

  return {
    vendorId: vendor.id,
    vendorName: vendor.displayName,
    vendorListingId: `${vendor.id}:${product.vendorSku || product.productId}`,
    productId: product.productId,
    productName: extracted.productName || product.productName,
    vendorSku: extracted.vendorSku || product.vendorSku || null,
    sourceUrl: product.url,
    packageSize: extracted.packageSize || product.packageSize || null,
    currencyCode: currency,
    itemPrice,
    shippingPrice,
    totalPrice: computeTotal(itemPrice, shippingPrice, currency),
    stockStatus: extracted.stockStatus || "unknown",
    dispatchEta: extracted.dispatchEta || null,
    sourceUpdatedText: extracted.lastVisibleUpdateText || null,
    productSummary: extracted.productSummary || null,
    primaryImageUrl: extracted.primaryImageUrl || null,
    metadata,
    extractedPayload: extracted,
    observedAt
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildScrapeFailure({ vendor, product, error, engine }) {
  return {
    vendorId: vendor.id,
    vendorName: vendor.displayName,
    productId: product.productId,
    productName: product.productName,
    sourceUrl: product.url,
    engine,
    selectorConfigName: product.selectorConfigName || vendor.selectorConfigName || null,
    message: error?.message || "Unknown scrape failure"
  };
}

export async function runDailyPriceJob({
  client,
  configPath,
  outputRoot = "./var",
  runAt = new Date().toISOString(),
  onScrapeFailure = null
}) {
  const startedAt = new Date().toISOString();
  const config = await loadVendorConfig(configPath);
  const previousSnapshotPath = path.join(outputRoot, "latest.json");
  const previousSnapshot = await readJson(previousSnapshotPath, {
    generatedAt: null,
    observations: []
  });

  const observations = [];
  const scrapeResults = [];
  const scrapeFailures = [];
  const thresholdByVendor = new Map();

  for (const vendor of config.vendors.filter((entry) => entry.enabled)) {
    thresholdByVendor.set(vendor.id, vendor.thresholdPercent ?? 0);

    for (const product of vendor.products) {
      const engine = product.engine || vendor.engine || process.env.PRICE_SCRAPE_ENGINE || "firecrawl";

      try {
        const response = await client.scrapeProduct({ vendor, product });
        const payload = response?.raw || {};
        const extracted = response?.extracted;
        const metadata = response?.metadata || {};

        if (!extracted) {
          throw new Error(`Scrape returned no extracted payload for ${product.url}`);
        }

        const primaryImageUrl = selectPrimaryImageUrl({
          extracted,
          responseData: {
            ...(payload || {}),
            images: response.images || []
          }
        });
        if (primaryImageUrl && !extracted.primaryImageUrl) {
          extracted.primaryImageUrl = primaryImageUrl;
        }

        const packageOfferSummary = enrichExtractionWithPackageOffers({
          text: response.markdown || "",
          html: payload.html || "",
          basePackageSize: extracted.packageSize || product.packageSize || null,
          fallbackItemPrice: extracted.priceAmount
        });

        if (!extracted.packageOffers && packageOfferSummary.packageOffers.length) {
          extracted.packageOffers = packageOfferSummary.packageOffers;
        }

        if (!extracted.bestPackageOffer && packageOfferSummary.bestPackageOffer) {
          extracted.bestPackageOffer = packageOfferSummary.bestPackageOffer;
        }

        const comparablePackageOffer = selectComparablePackageOffer(
          extracted.packageOffers || packageOfferSummary.packageOffers,
          extracted.packageSize || product.packageSize || null
        );

        if (!extracted.selectedPackageOffer && comparablePackageOffer) {
          extracted.selectedPackageOffer = comparablePackageOffer;
        }

        if ((extracted.priceAmount === null || extracted.priceAmount === undefined || extracted.priceAmount === "")
          && (comparablePackageOffer || packageOfferSummary.bestPackageOffer)) {
          extracted.priceAmount = (comparablePackageOffer || packageOfferSummary.bestPackageOffer).totalPrice;
        }

        const enrichedExtracted = mergeOfferMeta(extracted, vendor, product);

        const observation = normalizeObservation({
          vendor,
          product,
          extracted: enrichedExtracted,
          metadata,
          observedAt: runAt
        });

        observations.push(observation);
        scrapeResults.push({
          vendorId: vendor.id,
          productId: product.productId,
          sourceUrl: product.url,
          metadata,
          extracted: enrichedExtracted,
          primaryImageUrl,
          productSummary: enrichedExtracted.productSummary || null,
          imageCandidates: response.images || [],
          markdownPreview: response.markdown?.slice(0, 500) || null
        });
      } catch (error) {
        const failure = buildScrapeFailure({
          vendor,
          product,
          error,
          engine
        });
        scrapeFailures.push(failure);

        if (typeof onScrapeFailure === "function") {
          await onScrapeFailure(failure);
        }
      }

      const delayMs = Number(product.scrapeOptions?.delayMs ?? vendor.scrapeOptions?.delayMs ?? 0);
      if (delayMs > 0) {
        await sleep(delayMs);
      }
    }
  }

  const rawEvents = diffObservations(previousSnapshot.observations, observations, 0);
  const events = rawEvents.filter((event) => {
    const threshold = thresholdByVendor.get(event.vendorId) ?? 0;
    if (event.changeType === "first_seen" || event.changeType === "stock_changed") {
      return true;
    }
    return Math.abs(event.diffPercent ?? 0) >= threshold;
  });
  const runId = runAt.replace(/[:.]/g, "-");
  const runSnapshot = {
    generatedAt: runAt,
    observations,
    scrapeResults,
    scrapeFailures
  };

  const diffSnapshot = {
    generatedAt: runAt,
    previousGeneratedAt: previousSnapshot.generatedAt,
    events,
    scrapeFailures
  };

  await writeJson(path.join(outputRoot, "runs", `${runId}.json`), runSnapshot);
  await writeJson(path.join(outputRoot, "diffs", `${runId}.json`), diffSnapshot);
  await writeJson(previousSnapshotPath, runSnapshot);

  return {
    startedAt,
    runAt,
    observationCount: observations.length,
    eventCount: events.length,
    failureCount: scrapeFailures.length,
    outputRoot,
    observations,
    scrapeResults,
    scrapeFailures,
    events,
    config
  };
}
