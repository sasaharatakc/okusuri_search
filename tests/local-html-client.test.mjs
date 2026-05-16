import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { LocalHtmlPriceClient } from "../src/pricing/local-html-client.mjs";

test("LocalHtmlPriceClient extracts package offers from saved HTML", async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), "local-html-client-"));
  const filePath = path.join(tempRoot, "vendor.html");

  await writeFile(filePath, `
    <html>
      <head>
        <title>バイアグラ 100mg | テスト店舗</title>
        <meta property="og:image" content="/images/viagra.png" />
      </head>
      <body>
        <h1>バイアグラ 100mg</h1>
        <section>
          <h3>数量別価格</h3>
          <ul>
            <li>1箱 4錠 4,800円</li>
            <li>2箱 8錠 8,900円</li>
          </ul>
        </section>
      </body>
    </html>
  `, "utf8");

  const client = new LocalHtmlPriceClient();

  try {
    const result = await client.scrapeProduct({
      vendor: {
        id: "vendor-a",
        currency: "JPY"
      },
      product: {
        productId: "p1",
        productName: "バイアグラ 100mg",
        packageSize: "4錠",
        url: "https://example.test/product/1",
        localHtmlPath: filePath
      }
    });

    assert.equal(result.extracted.productName, "バイアグラ 100mg | テスト店舗");
    assert.equal(result.extracted.priceAmount, 4800);
    assert.equal(result.extracted.selectedPackageOffer.totalPrice, 4800);
    assert.equal(result.extracted.bestPackageOffer.totalPrice, 8900);
    assert.equal(result.extracted.packageOffers.length, 2);
    assert.equal(result.extracted.primaryImageUrl, "https://example.test/images/viagra.png");
    assert.equal(result.metadata.engine, "local-html");
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});
