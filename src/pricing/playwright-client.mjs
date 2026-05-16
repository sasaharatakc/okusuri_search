import { chromium } from "playwright";
import {
  buildPackageOfferSummaryFromRows,
  enrichExtractionWithPackageOffers,
  htmlToText,
  selectComparablePackageOffer
} from "./package-offers.mjs";

const DEFAULT_USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";

function normalizeWhitespace(value) {
  return String(value || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toSelectorValue(value) {
  if (!value) {
    return null;
  }

  if (value.startsWith("//") || value.startsWith("(//")) {
    return `xpath=${value}`;
  }

  return value;
}

function isBlank(value) {
  if (value === null || value === undefined) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.length === 0 || value.every(isBlank);
  }

  if (typeof value === "object") {
    return Object.keys(value).length === 0;
  }

  return String(value).trim() === "";
}

function applyTransforms(value, rule) {
  if (value === null || value === undefined) {
    return null;
  }

  let nextValue = typeof value === "string"
    ? (rule.preserveWhitespace ? String(value).trim() : normalizeWhitespace(value))
    : value;

  if (typeof nextValue === "string" && Array.isArray(rule.replace)) {
    for (const replacement of rule.replace) {
      if (!replacement?.pattern) {
        continue;
      }

      const expression = new RegExp(replacement.pattern, replacement.flags || "g");
      nextValue = nextValue.replace(expression, replacement.value || "");
    }
  }

  if (typeof nextValue === "string" && rule.regex) {
    const expression = new RegExp(rule.regex, rule.regexFlags || "");
    const match = expression.exec(nextValue);
    if (!match) {
      return null;
    }

    nextValue = match[rule.group ?? 1] ?? match[0] ?? null;
  }

  if (typeof nextValue === "string" && rule.trim === false) {
    return nextValue;
  }

  return typeof nextValue === "string" ? nextValue.trim() : nextValue;
}

async function readLocatorValue(locator, rule) {
  if (rule.attribute) {
    return locator.getAttribute(rule.attribute);
  }

  if (rule.html) {
    return locator.innerHTML();
  }

  return locator.textContent();
}

async function extractScalar(scope, rule) {
  const selector = toSelectorValue(rule.selector || rule.xpath);
  const locator = selector ? scope.locator(selector) : scope;

  if (rule.multiple) {
    const count = await locator.count();
    const values = [];

    for (let index = 0; index < count; index += 1) {
      const rawValue = await readLocatorValue(locator.nth(index), rule);
      const nextValue = applyTransforms(rawValue, rule);
      if (!isBlank(nextValue)) {
        values.push(nextValue);
      }
    }

    if (!values.length) {
      return null;
    }

    return values.join(rule.joinWith || "\n");
  }

  const target = locator.nth(rule.nth ?? 0);
  if ((await target.count()) === 0) {
    return null;
  }

  const rawValue = await readLocatorValue(target, rule);
  return applyTransforms(rawValue, rule);
}

async function extractCollection(scope, rule) {
  const selector = toSelectorValue(rule.selector || rule.xpath);
  if (!selector) {
    return null;
  }

  const locator = scope.locator(selector);
  const count = await locator.count();
  const rows = [];

  for (let index = 0; index < count; index += 1) {
    const rowScope = locator.nth(index);
    const nextRow = {};

    for (const [fieldName, fieldRule] of Object.entries(rule.fields || {})) {
      nextRow[fieldName] = await extractRule(rowScope, fieldRule);
    }

    if (Object.values(nextRow).some((value) => !isBlank(value))) {
      rows.push(nextRow);
    }
  }

  return rows.length ? rows : null;
}

async function extractRule(scope, spec) {
  const rules = Array.isArray(spec) ? spec : [spec];

  for (const item of rules) {
    const rule = typeof item === "string" ? { selector: item } : item;
    if (!rule) {
      continue;
    }

    const value = rule.type === "collection"
      ? await extractCollection(scope, rule)
      : await extractScalar(scope, rule);

    if (!isBlank(value)) {
      return value;
    }
  }

  return null;
}

function absolutizeUrl(value, baseUrl) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return value;
  }
}

export class PlaywrightPriceClient {
  constructor({ launchOptions = {} } = {}) {
    this.launchOptions = launchOptions;
    this.browser = null;
  }

  async getBrowser({ proxyServer } = {}) {
    if (!this.browser) {
      const launchOptions = {
        headless: true,
        ...this.launchOptions
      };

      if (proxyServer && proxyServer !== "auto") {
        launchOptions.proxy = {
          server: proxyServer
        };
      }

      this.browser = await chromium.launch(launchOptions);
    }

    return this.browser;
  }

  async scrapeProduct({ vendor, product }) {
    const selectorConfig = product.selectorConfig || vendor.selectorConfig;
    if (!selectorConfig) {
      throw new Error(`Missing selectorConfig for ${product.url}`);
    }

    const scrapeOptions = {
      timeout: 60000,
      waitUntil: "networkidle",
      waitFor: 1000,
      ...vendor.scrapeOptions,
      ...product.scrapeOptions
    };

    const browser = await this.getBrowser({
      proxyServer: scrapeOptions.proxyServer || scrapeOptions.proxy
    });
    const context = await browser.newContext({
      userAgent: scrapeOptions.userAgent || DEFAULT_USER_AGENT,
      locale: scrapeOptions.locale || "ja-JP",
      viewport: scrapeOptions.viewport || { width: 1440, height: 1200 },
      extraHTTPHeaders: scrapeOptions.headers || undefined
    });

    const page = await context.newPage();

    try {
      await page.goto(product.url, {
        timeout: scrapeOptions.timeout,
        waitUntil: scrapeOptions.waitUntil
      });

      if (scrapeOptions.waitForSelector) {
        await page.locator(toSelectorValue(scrapeOptions.waitForSelector)).first().waitFor({
          state: "visible",
          timeout: scrapeOptions.timeout
        });
      }

      if (scrapeOptions.waitFor > 0) {
        await page.waitForTimeout(scrapeOptions.waitFor);
      }

      const extractedFields = {};
      for (const [fieldName, rule] of Object.entries(selectorConfig)) {
        extractedFields[fieldName] = await extractRule(page, rule);
      }

      const html = await page.content();
      const pageText = extractedFields.pageText || htmlToText(html);
      const packageOfferSummaryFromRows = buildPackageOfferSummaryFromRows(
        extractedFields.packageOfferRows,
        {
          fallbackPackageSize: extractedFields.packageSize || product.packageSize || null
        }
      );
      const packageOfferSummaryFromText = enrichExtractionWithPackageOffers({
        text: [extractedFields.packageOfferText, pageText].filter(Boolean).join("\n"),
        basePackageSize: extractedFields.packageSize || product.packageSize || null,
        fallbackItemPrice: extractedFields.priceAmount
      });
      const packageOffers = packageOfferSummaryFromRows.packageOffers.length
        ? packageOfferSummaryFromRows.packageOffers
        : packageOfferSummaryFromText.packageOffers;
      const bestPackageOffer = packageOfferSummaryFromRows.bestPackageOffer
        || packageOfferSummaryFromText.bestPackageOffer;
      const comparablePackageOffer = selectComparablePackageOffer(
        packageOffers,
        extractedFields.packageSize || product.packageSize || null
      );

      const extracted = {
        productName: extractedFields.productName || product.productName,
        vendorSku: extractedFields.vendorSku || product.vendorSku || null,
        packageSize: extractedFields.packageSize || product.packageSize || null,
        priceAmount: extractedFields.priceAmount ?? comparablePackageOffer?.totalPrice ?? bestPackageOffer?.totalPrice ?? null,
        priceCurrency: extractedFields.priceCurrency || vendor.currency || "JPY",
        shippingAmount: extractedFields.shippingAmount ?? null,
        shippingCurrency: extractedFields.shippingCurrency || null,
        stockStatus: extractedFields.stockStatus || "unknown",
        dispatchEta: extractedFields.dispatchEta || null,
        lastVisibleUpdateText: extractedFields.lastVisibleUpdateText || null,
        productSummary: extractedFields.productSummary || null,
        primaryImageUrl: absolutizeUrl(extractedFields.primaryImageUrl, page.url()),
        notes: extractedFields.notes || null
      };

      if (!extracted.packageSize && bestPackageOffer?.unitCount && bestPackageOffer?.unitLabel) {
        extracted.packageSize = `${bestPackageOffer.unitCount}${bestPackageOffer.unitLabel}`;
      }

      if (packageOffers.length) {
        extracted.packageOffers = packageOffers;
      }

      if (comparablePackageOffer) {
        extracted.selectedPackageOffer = comparablePackageOffer;
      }

      if (bestPackageOffer) {
        extracted.bestPackageOffer = bestPackageOffer;
      }

      return {
        extracted,
        metadata: {
          engine: "playwright",
          finalUrl: page.url(),
          title: await page.title()
        },
        markdown: pageText,
        images: extracted.primaryImageUrl ? [extracted.primaryImageUrl] : [],
        raw: {
          html,
          extractedFields
        }
      };
    } finally {
      await context.close();
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}
