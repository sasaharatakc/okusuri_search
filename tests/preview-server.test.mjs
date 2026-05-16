import test from "node:test";
import assert from "node:assert/strict";
import { resolvePreviewRoute } from "../src/preview/server.mjs";

test("preview routes resolve kakaku-like category pages and filtered api", async () => {
  const home = resolvePreviewRoute("/");
  assert.equal(home.statusCode, 200);
  assert.match(home.body, /医療品カテゴリごとに並び替え/);

  const category = resolvePreviewRoute("/categories/aga");
  assert.equal(category.statusCode, 200);
  assert.match(category.body, /AGA・育毛/);

  const product = resolvePreviewRoute("/products/tadalafil-20mg-20-tabs");
  assert.equal(product.statusCode, 200);
  assert.match(product.body, /参考最安価格/);

  const api = resolvePreviewRoute("/api/products?category=aga");
  const apiJson = JSON.parse(api.body);
  assert.equal(api.statusCode, 200);
  assert.equal(apiJson.count, 2);

  const categoryApi = resolvePreviewRoute("/api/categories");
  const categoryJson = JSON.parse(categoryApi.body);
  assert.equal(categoryApi.statusCode, 200);
  assert.equal(categoryJson.count, 3);
});
