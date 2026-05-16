import test from "node:test";
import assert from "node:assert/strict";
import {
  computeTotal,
  createPriceChangeEvent,
  diffObservations,
  normalizeNumber
} from "../src/pricing/diff.mjs";

test("normalizeNumber parses formatted price strings", () => {
  assert.equal(normalizeNumber("JPY 12,800"), 12800);
  assert.equal(normalizeNumber(null), null);
});

test("computeTotal adds item and shipping prices", () => {
  assert.equal(computeTotal(1000, 300, "JPY"), 1300);
  assert.equal(computeTotal("1200", null, "JPY"), 1200);
});

test("createPriceChangeEvent detects price_down", () => {
  const event = createPriceChangeEvent(
    { itemPrice: 1000, shippingPrice: 200, totalPrice: 1200, stockStatus: "in_stock" },
    { itemPrice: 900, shippingPrice: 200, totalPrice: 1100, stockStatus: "in_stock" }
  );

  assert.equal(event.changeType, "price_down");
  assert.equal(event.diffAmount, -100);
});

test("diffObservations emits first_seen and stock_changed events", () => {
  const next = [
    {
      vendorId: "vendor-a",
      vendorListingId: "listing-1",
      productId: "product-1",
      itemPrice: 1000,
      shippingPrice: 0,
      totalPrice: 1000,
      stockStatus: "in_stock",
      observedAt: "2026-05-12T00:00:00Z"
    }
  ];

  const firstRun = diffObservations([], next, 0);
  assert.equal(firstRun.length, 1);
  assert.equal(firstRun[0].changeType, "first_seen");

  const changed = diffObservations(next, [
    {
      ...next[0],
      stockStatus: "out_of_stock",
      observedAt: "2026-05-13T00:00:00Z"
    }
  ], 0);

  assert.equal(changed.length, 1);
  assert.equal(changed[0].changeType, "stock_changed");
});
