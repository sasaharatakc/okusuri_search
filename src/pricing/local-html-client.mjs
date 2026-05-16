import path from "node:path";
import { readFile } from "node:fs/promises";
import {
  enrichExtractionWithPackageOffers,
  htmlToText,
  selectComparablePackageOffer
} from "./package-offers.mjs";

function normalizeWhitespace(value) {
  return String(value || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractTitle(html) {
  const ogMatch = /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["'][^>]*>/i.exec(html);
  if (ogMatch?.[1]) {
    return normalizeWhitespace(ogMatch[1]);
  }

  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (titleMatch?.[1]) {
    return normalizeWhitespace(titleMatch[1]);
  }

  const h1Match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (h1Match?.[1]) {
    return normalizeWhitespace(h1Match[1].replace(/<[^>]+>/g, " "));
  }

  return null;
}

function extractPrimaryImageUrl(html, baseUrl) {
  const ogMatch = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i.exec(html);
  const srcMatch = ogMatch?.[1]
    ? ogMatch[1]
    : /<img[^>]+src=["']([^"']+)["'][^>]*>/i.exec(html)?.[1];

  if (!srcMatch) {
    return null;
  }

  try {
    return new URL(srcMatch, baseUrl).toString();
  } catch {
    return srcMatch;
  }
}

function buildSummary(text, title) {
  const lines = normalizeWhitespace(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => line !== title);

  return lines.slice(0, 4).join("\n") || null;
}

function resolveSnapshotPath({ vendor, product }) {
  const configuredPath = product.localHtmlPath || product.snapshotPath || vendor.localHtmlPath || vendor.snapshotPath;
  if (!configuredPath) {
    throw new Error(`Missing localHtmlPath for ${product.url}`);
  }

  return path.resolve(configuredPath);
}

export class LocalHtmlPriceClient {
  async scrapeProduct({ vendor, product }) {
    const snapshotPath = resolveSnapshotPath({ vendor, product });
    const html = await readFile(snapshotPath, "utf8");
    const pageText = htmlToText(html);
    const packageOfferSummary = enrichExtractionWithPackageOffers({
      text: pageText,
      html,
      basePackageSize: product.packageSize || null,
      fallbackItemPrice: null
    });
    const bestPackageOffer = packageOfferSummary.bestPackageOffer;
    const comparablePackageOffer = selectComparablePackageOffer(
      packageOfferSummary.packageOffers,
      product.packageSize || null
    );

    return {
      extracted: {
        productName: extractTitle(html) || product.productName,
        vendorSku: product.vendorSku || null,
        packageSize: product.packageSize || (
          comparablePackageOffer || bestPackageOffer
            ? `${(comparablePackageOffer || bestPackageOffer).unitCount}${(comparablePackageOffer || bestPackageOffer).unitLabel}`
            : null
        ),
        priceAmount: comparablePackageOffer?.totalPrice ?? bestPackageOffer?.totalPrice ?? null,
        priceCurrency: vendor.currency || "JPY",
        shippingAmount: null,
        shippingCurrency: null,
        stockStatus: "manual_snapshot",
        dispatchEta: null,
        lastVisibleUpdateText: null,
        productSummary: buildSummary(pageText, product.productName),
        primaryImageUrl: extractPrimaryImageUrl(html, product.url),
        notes: `Loaded from local HTML snapshot: ${snapshotPath}`,
        packageOffers: packageOfferSummary.packageOffers,
        selectedPackageOffer: comparablePackageOffer,
        bestPackageOffer
      },
      metadata: {
        engine: "local-html",
        snapshotPath,
        title: extractTitle(html) || product.productName
      },
      markdown: pageText,
      images: extractPrimaryImageUrl(html, product.url)
        ? [extractPrimaryImageUrl(html, product.url)]
        : [],
      raw: {
        html
      }
    };
  }

  async close() {}
}
