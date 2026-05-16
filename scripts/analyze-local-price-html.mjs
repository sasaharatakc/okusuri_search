import path from "node:path";
import { readFile } from "node:fs/promises";
import {
  enrichExtractionWithPackageOffers,
  htmlToText
} from "../src/pricing/package-offers.mjs";

function printUsage() {
  console.error("Usage: node scripts/analyze-local-price-html.mjs <file> [--base-package-size=20錠] [--format=auto|html|text]");
}

function parseArgs(argv) {
  const options = {
    filePath: null,
    basePackageSize: null,
    format: "auto"
  };

  for (const entry of argv) {
    if (!entry.startsWith("--") && !options.filePath) {
      options.filePath = entry;
      continue;
    }

    if (entry.startsWith("--base-package-size=")) {
      options.basePackageSize = entry.slice("--base-package-size=".length);
      continue;
    }

    if (entry.startsWith("--format=")) {
      options.format = entry.slice("--format=".length);
      continue;
    }
  }

  return options;
}

function detectFormat(raw, explicitFormat) {
  if (explicitFormat === "html" || explicitFormat === "text") {
    return explicitFormat;
  }

  return /<(?:html|body|div|table|section|article|p|li)\b/i.test(raw) ? "html" : "text";
}

const options = parseArgs(process.argv.slice(2));
if (!options.filePath) {
  printUsage();
  process.exit(1);
}

const resolvedPath = path.resolve(options.filePath);
const raw = await readFile(resolvedPath, "utf8");
const format = detectFormat(raw, options.format);
const text = format === "html" ? htmlToText(raw) : raw;
const result = enrichExtractionWithPackageOffers({
  text,
  basePackageSize: options.basePackageSize
});

console.log(JSON.stringify({
  filePath: resolvedPath,
  detectedFormat: format,
  basePackageSize: options.basePackageSize,
  bestPackageOffer: result.bestPackageOffer,
  packageOffers: result.packageOffers,
  previewText: text.slice(0, 500)
}, null, 2));
