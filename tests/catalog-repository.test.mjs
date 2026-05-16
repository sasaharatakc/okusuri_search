import test from "node:test";
import assert from "node:assert/strict";
import {
  getCatalogHomeData,
  getCategoryPageData,
  getCategoriesIndex,
  getProductHistoryPageData,
  getProductPageData,
  getProductsApiPayload,
  getSearchPageData
} from "../src/catalog/repository.mjs";

test("catalog repository returns fallback home data", async () => {
  const result = await getCatalogHomeData();
  assert.equal(result.categories.length, 3);
  assert.equal(result.sections.length, 3);
});

test("catalog repository returns fallback category data", async () => {
  const result = await getCategoryPageData("ed");
  assert.equal(result.category.slug, "ed");
  assert.equal(result.products.length, 5);
  assert.deepEqual(
    result.products.map((product) => product.slug),
    [
      "kamagra-gold-50mg-4-tabs",
      "kamagra-gold-100mg-4-tabs",
      "tadalafil-20mg-20-tabs",
      "sildenafil-100mg-4-tabs",
      "sildenafil-50mg-20-tabs"
    ]
  );
});

test("categories index returns all categories", async () => {
  const result = await getCategoriesIndex();
  assert.equal(result.categories.length, 3);
});

test("product page data returns offers, history, and related products", async () => {
  const result = await getProductPageData("tadalafil-20mg-20-tabs");
  assert.equal(result.product.slug, "tadalafil-20mg-20-tabs");
  assert.equal(result.product.offers.length, 3);
  assert.ok(result.product.imageUrl.startsWith("data:image/"));
  assert.ok(result.product.priceHistory.length >= 7);
  assert.equal(result.product.offers[0].unitLabel, "錠");
  assert.ok(result.product.offers[0].unitPrice > 0);
  assert.equal(result.relatedProducts.length, 4);
});

test("search page data groups matching products by category", async () => {
  const result = await getSearchPageData("フィナ", "aga");
  assert.equal(result.total, 1);
  assert.equal(result.groups.length, 1);
  assert.equal(result.groups[0].category.slug, "aga");
});

test("product history page exposes chart data", async () => {
  const result = await getProductHistoryPageData("sildenafil-50mg-20-tabs");
  assert.equal(result.product.slug, "sildenafil-50mg-20-tabs");
  assert.ok(Array.isArray(result.priceHistory));
  assert.ok(result.priceHistory.length >= 7);
});

test("products api payload returns filtered products", async () => {
  const result = await getProductsApiPayload({ queryText: "ハイドロ", categorySlug: "beauty" });
  assert.equal(result.count, 1);
  assert.equal(result.products[0].slug, "hydroquinone-4-cream-20g");
});

test("sildenafil 50mg page only shows 50mg vendors with computed unit prices", async () => {
  const result = await getProductPageData("sildenafil-50mg-20-tabs");
  assert.equal(result.product.name, "バイアグラ 50mg 4錠比較");
  assert.equal(result.product.offers.length, 2);
  assert.deepEqual(result.product.offers.map((offer) => offer.vendorName), ["お薬なび", "オオサカ堂"]);
  assert.equal(result.product.offers[0].unitPrice, 1625);
  assert.equal(result.product.offers[1].unitPrice, 2180.8);
  assert.deepEqual(result.product.offers.map((offer) => offer.totalPrice), [6500, 8723]);
});

test("sildenafil 100mg page only shows 100mg vendors", async () => {
  const result = await getProductPageData("sildenafil-100mg-4-tabs");
  assert.equal(result.product.name, "バイアグラ 100mg 4錠比較");
  assert.equal(result.product.offers.length, 3);
  assert.equal(result.product.offers[0].vendorName, "お薬ショップ");
  assert.equal(result.product.offers[0].unitPrice, 1525);
});

test("kamagra 50mg page only shows 50mg vendors", async () => {
  const result = await getProductPageData("kamagra-gold-50mg-4-tabs");
  assert.equal(result.product.name, "カマグラゴールド 50mg 4錠比較");
  assert.equal(result.product.offers.length, 2);
  assert.deepEqual(result.product.offers.map((offer) => offer.vendorName), ["オオサカ堂", "お薬なび"]);
  assert.equal(result.product.offers[0].unitPrice, 449.5);
  assert.equal(result.product.offers[1].unitPrice, 481.5);
});

test("kamagra 100mg page shows all vendors with total-based unit prices", async () => {
  const result = await getProductPageData("kamagra-gold-100mg-4-tabs");
  assert.equal(result.product.name, "カマグラゴールド 100mg 4錠比較");
  assert.equal(result.product.offers.length, 3);
  assert.deepEqual(result.product.offers.map((offer) => offer.vendorName), ["オオサカ堂", "お薬なび", "お薬ショップ"]);
  assert.deepEqual(result.product.offers.map((offer) => offer.totalPrice), [1901, 2116, 2350]);
  assert.equal(result.product.offers[2].unitPrice, 587.5);
});
