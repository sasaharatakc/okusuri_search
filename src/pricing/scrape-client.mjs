import { FirecrawlClient } from "../firecrawl/client.mjs";
import { LocalHtmlPriceClient } from "./local-html-client.mjs";
import { PlaywrightPriceClient } from "./playwright-client.mjs";

export const PRICE_EXTRACTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    productName: { type: "string" },
    vendorSku: { type: "string" },
    packageSize: { type: "string" },
    priceAmount: { type: ["number", "string"] },
    priceCurrency: { type: "string" },
    shippingAmount: { type: ["number", "string", "null"] },
    shippingCurrency: { type: ["string", "null"] },
    stockStatus: { type: "string" },
    dispatchEta: { type: "string" },
    lastVisibleUpdateText: { type: "string" },
    productSummary: { type: "string" },
    primaryImageUrl: { type: ["string", "null"] },
    notes: { type: "string" }
  },
  required: ["productName", "priceAmount", "priceCurrency", "stockStatus"]
};

export function resolveScrapeEngine({ vendor, product }) {
  return (
    product?.engine ||
    vendor?.engine ||
    process.env.PRICE_SCRAPE_ENGINE ||
    "firecrawl"
  );
}

export function createFirecrawlScrapeRequest(vendor, product) {
  return {
    url: product.url,
    formats: [
      {
        type: "json",
        schema: PRICE_EXTRACTION_SCHEMA,
        prompt: product.extractionPrompt || vendor.defaultPrompt || "Extract the visible product title, current price, shipping fee, stock status, dispatch ETA, a short product summary, any visible product image URL, and any visible product update text."
      },
      "markdown",
      "images"
    ],
    onlyMainContent: vendor.scrapeOptions?.onlyMainContent ?? false,
    waitFor: vendor.scrapeOptions?.waitFor ?? 1000,
    timeout: vendor.scrapeOptions?.timeout ?? 60000,
    proxy: vendor.scrapeOptions?.proxy ?? "auto",
    storeInCache: vendor.scrapeOptions?.storeInCache ?? true,
    blockAds: vendor.scrapeOptions?.blockAds ?? true
  };
}

export class PriceScrapeClient {
  constructor({
    firecrawlClient = null,
    playwrightClient = null
  } = {}) {
    this.firecrawlClient = firecrawlClient;
    this.playwrightClient = playwrightClient || new PlaywrightPriceClient();
    this.localHtmlClient = new LocalHtmlPriceClient();
  }

  async scrapeProduct({ vendor, product }) {
    const engine = resolveScrapeEngine({ vendor, product });

    if (engine === "playwright") {
      return this.playwrightClient.scrapeProduct({ vendor, product });
    }

    if (engine === "local-html") {
      return this.localHtmlClient.scrapeProduct({ vendor, product });
    }

    if (engine !== "firecrawl") {
      throw new Error(`Unsupported scrape engine: ${engine}`);
    }

    const client = this.firecrawlClient || new FirecrawlClient();
    const response = await client.scrape(createFirecrawlScrapeRequest(vendor, product));
    const payload = response?.data || {};
    const extracted = payload.json;

    if (!extracted) {
      throw new Error(`Firecrawl JSON extraction returned no data for ${product.url}`);
    }

    return {
      extracted,
      metadata: {
        ...(payload.metadata || {}),
        engine
      },
      markdown: payload.markdown || "",
      images: payload.images || [],
      raw: payload
    };
  }

  async close() {
    if (this.playwrightClient?.close) {
      await this.playwrightClient.close();
    }

    if (this.localHtmlClient?.close) {
      await this.localHtmlClient.close();
    }
  }
}
