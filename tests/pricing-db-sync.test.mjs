import test from "node:test";
import assert from "node:assert/strict";
import { buildTargetLookup, resolveTarget } from "../src/pricing/db-sync.mjs";

test("productId should win over sourceUrl when multiple strengths share the same vendor URL", async () => {
  const sharedUrl = "https://example.test/shared";
  const lookup = buildTargetLookup({
    vendors: [
      {
        id: "okusurinavi",
        vendorSlug: "okusurinavi",
        products: [
          {
            productId: "kamagra-50mg-okusurinavi",
            productSlug: "kamagra-gold-50mg-4-tabs",
            url: sharedUrl
          },
          {
            productId: "kamagra-100mg-okusurinavi",
            productSlug: "kamagra-gold-100mg-4-tabs",
            url: sharedUrl
          }
        ]
      }
    ]
  });

  const target = resolveTarget(lookup, {
    vendorId: "okusurinavi",
    productId: "kamagra-50mg-okusurinavi",
    sourceUrl: sharedUrl
  });

  assert.equal(target?.productSlug, "kamagra-gold-50mg-4-tabs");
});
