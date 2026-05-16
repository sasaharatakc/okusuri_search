import test from "node:test";
import assert from "node:assert/strict";
import { extractImageCandidates, selectPrimaryImageUrl } from "../src/pricing/media.mjs";

test("selectPrimaryImageUrl prefers extracted product image", () => {
  const value = selectPrimaryImageUrl({
    extracted: {
      primaryImageUrl: "https://cdn.example.com/product-main.webp"
    },
    responseData: {
      images: ["https://cdn.example.com/product-alt.webp"]
    }
  });

  assert.equal(value, "https://cdn.example.com/product-main.webp");
});

test("extractImageCandidates falls back to Firecrawl image formats and branding", () => {
  const values = extractImageCandidates({
    extracted: {},
    responseData: {
      images: [
        { src: "https://cdn.example.com/gallery-1.webp" },
        "https://cdn.example.com/gallery-2.webp"
      ],
      branding: {
        images: {
          ogImage: "https://cdn.example.com/og.webp"
        }
      }
    }
  });

  assert.deepEqual(values, [
    "https://cdn.example.com/gallery-1.webp",
    "https://cdn.example.com/gallery-2.webp",
    "https://cdn.example.com/og.webp"
  ]);
});
