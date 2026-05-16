import { FirecrawlClient } from "../src/firecrawl/client.mjs";

const url = process.argv[2];

if (!url) {
  console.error("Usage: node scripts/firecrawl-map.mjs <url>");
  process.exit(1);
}

const client = new FirecrawlClient();
const result = await client.map({
  url,
  limit: 100,
  includeSubdomains: false,
  ignoreQueryParameters: true,
  timeout: 60000
});

console.log(JSON.stringify({
  success: result.success,
  count: Array.isArray(result.links) ? result.links.length : 0,
  links: result.links?.slice(0, 20) || []
}, null, 2));
