import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { runDailyPriceJob } from "../src/pricing/job.mjs";

test("runDailyPriceJob continues after an item scrape failure", async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), "price-job-"));
  const configPath = path.join(tempRoot, "vendors.json");
  const outputRoot = path.join(tempRoot, "var");
  const scrapeFailures = [];

  await writeFile(configPath, JSON.stringify({
    vendors: [
      {
        id: "medicine-shop",
        displayName: "Medicine.Shop",
        enabled: true,
        engine: "playwright",
        thresholdPercent: 0,
        scrapeOptions: {
          delayMs: 0
        },
        products: [
          {
            productId: "good-product",
            productName: "Good Product",
            vendorSku: "GOOD-1",
            url: "https://example.test/good",
            packageSize: "28錠"
          },
          {
            productId: "bad-product",
            productName: "Bad Product",
            vendorSku: "BAD-1",
            url: "https://example.test/bad",
            packageSize: "10錠"
          }
        ]
      }
    ]
  }), "utf8");

  const client = {
    async scrapeProduct({ product }) {
      if (product.productId === "bad-product") {
        throw new Error("Selector extraction failed");
      }

      return {
        extracted: {
          productName: "Good Product",
          packageSize: "28錠",
          priceAmount: 5950,
          priceCurrency: "JPY",
          stockStatus: "在庫あり",
          dispatchEta: "通常10〜14日で発送予定",
          bestPackageOffer: {
            label: "7 枚 OF 28 錠",
            totalPrice: 5950,
            unitCount: 28,
            unitLabel: "錠",
            pricePerUnit: 213
          }
        },
        metadata: {
          engine: "playwright"
        },
        markdown: "7 枚 OF 28 錠 5,950円 213円 / 錠 あたり",
        images: []
      };
    }
  };

  try {
    const result = await runDailyPriceJob({
      client,
      configPath,
      outputRoot,
      runAt: "2026-05-14T00:00:00.000Z",
      onScrapeFailure: async (failure) => {
        scrapeFailures.push(failure);
      }
    });

    assert.equal(result.observationCount, 1);
    assert.equal(result.failureCount, 1);
    assert.equal(result.events.length, 1);
    assert.equal(scrapeFailures.length, 1);
    assert.equal(scrapeFailures[0].productId, "bad-product");
    assert.equal(result.observations[0].itemPrice, 5950);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});

test("runDailyPriceJob prefers the configured package size over bulk best-unit offers", async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), "price-job-comparable-"));
  const configPath = path.join(tempRoot, "vendors.json");
  const outputRoot = path.join(tempRoot, "var");

  await writeFile(configPath, JSON.stringify({
    vendors: [
      {
        id: "medicine-shop",
        displayName: "Medicine.Shop",
        enabled: true,
        engine: "playwright",
        thresholdPercent: 0,
        products: [
          {
            productId: "good-product",
            productName: "Good Product",
            vendorSku: "GOOD-1",
            url: "https://example.test/good",
            packageSize: "4錠"
          }
        ]
      }
    ]
  }), "utf8");

  const client = {
    async scrapeProduct() {
      return {
        extracted: {
          productName: "Good Product",
          packageSize: "4錠",
          priceAmount: null,
          priceCurrency: "JPY",
          stockStatus: "在庫あり",
          packageOffers: [
            {
              label: "7枚",
              totalPrice: 35200,
              unitCount: 28,
              unitLabel: "錠",
              pricePerUnit: 1257.1
            },
            {
              label: "1枚",
              totalPrice: 5300,
              unitCount: 4,
              unitLabel: "錠",
              pricePerUnit: 1325
            }
          ],
          bestPackageOffer: {
            label: "7枚",
            totalPrice: 35200,
            unitCount: 28,
            unitLabel: "錠",
            pricePerUnit: 1257.1
          }
        },
        metadata: {
          engine: "playwright"
        },
        markdown: "1枚 OF 4錠 5,300円 / 7枚 OF 28錠 35,200円",
        images: []
      };
    }
  };

  try {
    const result = await runDailyPriceJob({
      client,
      configPath,
      outputRoot,
      runAt: "2026-05-15T00:00:00.000Z"
    });

    assert.equal(result.observations.length, 1);
    assert.equal(result.observations[0].itemPrice, 5300);
    assert.equal(result.observations[0].extractedPayload.selectedPackageOffer.label, "1枚");
    assert.equal(result.observations[0].extractedPayload.bestPackageOffer.label, "7枚");
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});

test("runDailyPriceJob applies shipping rules and offer metadata overrides", async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), "price-job-shipping-"));
  const configPath = path.join(tempRoot, "vendors.json");
  const outputRoot = path.join(tempRoot, "var");

  await writeFile(configPath, JSON.stringify({
    vendors: [
      {
        id: "medicine-shop",
        displayName: "Medicine.Shop",
        enabled: true,
        engine: "playwright",
        thresholdPercent: 0,
        shippingRules: {
          mode: "threshold-free",
          threshold: 10000,
          flatAmount: 800
        },
        products: [
          {
            productId: "kamagra-100",
            productName: "カマグラゴールド 100mg 4錠比較",
            vendorSku: "PROD-104",
            url: "https://example.test/kamagra-100",
            packageSize: "4錠",
            offerMeta: {
              badges: ["実URL", "100mg", "送料800円"],
              listedStrengthText: "100mg",
              comparisonStatus: "比較対象"
            }
          }
        ]
      }
    ]
  }), "utf8");

  const client = {
    async scrapeProduct() {
      return {
        extracted: {
          productName: "カマグラゴールド 100mg",
          packageSize: "4錠",
          priceAmount: 1550,
          priceCurrency: "JPY",
          stockStatus: "在庫あり",
          packageOffers: [
            {
              label: "1箱",
              totalPrice: 1550,
              unitCount: 4,
              unitLabel: "錠",
              pricePerUnit: 387.5
            }
          ],
          selectedPackageOffer: {
            label: "1箱",
            totalPrice: 1550,
            unitCount: 4,
            unitLabel: "錠",
            pricePerUnit: 387.5
          }
        },
        metadata: {
          engine: "playwright"
        },
        markdown: "1箱 OF 4錠 1,550円",
        images: []
      };
    }
  };

  try {
    const result = await runDailyPriceJob({
      client,
      configPath,
      outputRoot,
      runAt: "2026-05-16T00:00:00.000Z"
    });

    assert.equal(result.observations.length, 1);
    assert.equal(result.observations[0].itemPrice, 1550);
    assert.equal(result.observations[0].shippingPrice, 800);
    assert.equal(result.observations[0].totalPrice, 2350);
    assert.deepEqual(result.observations[0].extractedPayload.badges, ["実URL", "100mg", "送料800円"]);
    assert.equal(result.observations[0].extractedPayload.listedStrengthText, "100mg");
    assert.equal(result.observations[0].extractedPayload.comparisonStatus, "比較対象");
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});
