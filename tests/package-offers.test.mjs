import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPackageOfferSummaryFromRows,
  enrichExtractionWithPackageOffers,
  extractPackageOffersFromText,
  htmlToText,
  parseUnitCountFromPackageSize
} from "../src/pricing/package-offers.mjs";

test("parseUnitCountFromPackageSize reads tablet counts", () => {
  assert.deepEqual(parseUnitCountFromPackageSize("20錠"), {
    count: 20,
    label: "錠"
  });
  assert.deepEqual(parseUnitCountFromPackageSize("30 tablets"), {
    count: 30,
    label: "錠"
  });
});

test("extractPackageOffersFromText pairs set prices with a base package size", () => {
  const text = `
    シルデナフィル 50mg
    1箱 4錠 1,212円
    2箱 2,180円
    3箱 2,970円
  `;

  const offers = extractPackageOffersFromText(text, {
    basePackageSize: "4錠"
  });

  assert.equal(offers.length, 3);
  assert.deepEqual(offers.map((offer) => offer.unitCount), [12, 8, 4]);
  assert.equal(offers[0].label, "3箱");
  assert.equal(offers[0].pricePerUnit, 247.5);
});

test("extractPackageOffersFromText ignores per-unit headline prices", () => {
  const text = `
    在庫あり
    475円 → 213円 （1 錠 あたりの価格）
    数量別価格
    1 枚 OF 4 錠
    1,900円 475円 / 錠 あたり
    5 枚 OF 20 錠
    9,500円 → 5,050円 253円 / 錠 あたり
    7 枚 OF 28 錠
    13,300円 → 5,950円 213円 / 錠 あたり
  `;

  const offers = extractPackageOffersFromText(text, {
    basePackageSize: "4錠"
  });

  assert.equal(offers[0].totalPrice, 5950);
  assert.equal(offers[0].unitCount, 28);
  assert.equal(offers[0].pricePerUnit, 212.5);
});

test("extractPackageOffersFromText ignores shipping fee lines when matching package offers", () => {
  const text = `
    【ED治療薬】 バイアグラ 100mg
    送料は全国一律 1,000円です。商品合計が 1万円以上の場合は送料無料です。
    100mg の通販価格
    内容量
    販売価格
    4錠
    6,890円（1,723円）1錠あたり
    20錠
    31,540円（1,577円）1錠あたり
  `;

  const offers = extractPackageOffersFromText(text, {
    basePackageSize: "4錠"
  });

  const comparableOffer = offers.find((offer) => offer.unitCount === 4);
  assert.ok(comparableOffer);
  assert.equal(comparableOffer.totalPrice, 6890);
});

test("htmlToText keeps visible text and strips markup", () => {
  const html = `
    <html>
      <body>
        <h1>タダラフィル 20mg</h1>
        <table>
          <tr><td>1箱 20錠</td><td>3,980円</td></tr>
          <tr><td>2箱</td><td>7,200円</td></tr>
        </table>
      </body>
    </html>
  `;

  const text = htmlToText(html);
  assert.match(text, /タダラフィル 20mg/);
  assert.match(text, /1箱 20錠/);
  assert.match(text, /7,200円/);
});

test("enrichExtractionWithPackageOffers falls back to the listed package size", () => {
  const result = enrichExtractionWithPackageOffers({
    text: "現在価格 3,980円 在庫あり",
    basePackageSize: "20錠",
    fallbackItemPrice: 3980
  });

  assert.equal(result.packageOffers.length, 1);
  assert.equal(result.bestPackageOffer.unitCount, 20);
  assert.equal(result.bestPackageOffer.pricePerUnit, 199);
});

test("buildPackageOfferSummaryFromRows normalizes selector-extracted rows", () => {
  const result = buildPackageOfferSummaryFromRows([
    {
      labelText: "1 枚 OF 4 錠",
      qtyText: "4 錠",
      priceText: "1,900円",
      unitPriceText: "475円 / 錠 あたり"
    },
    {
      labelText: "7 枚 OF 28 錠",
      qtyText: "28錠",
      priceText: "13,300円 → 5,950円",
      unitPriceText: "213円 / 錠 あたり"
    }
  ]);

  assert.equal(result.packageOffers.length, 2);
  assert.equal(result.bestPackageOffer.label, "7 枚 OF 28 錠");
  assert.equal(result.bestPackageOffer.totalPrice, 5950);
  assert.equal(result.bestPackageOffer.unitCount, 28);
  assert.equal(result.bestPackageOffer.pricePerUnit, 213);
});
