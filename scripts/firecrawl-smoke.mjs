import { FirecrawlClient } from "../src/firecrawl/client.mjs";

const url = process.argv[2] || "https://firecrawl.dev";

const client = new FirecrawlClient();
const result = await client.scrape({
  url,
  formats: ["markdown", "links"],
  onlyMainContent: true,
  timeout: 60000
});

console.log(JSON.stringify({
  success: result.success,
  sourceURL: result?.data?.metadata?.sourceURL,
  title: result?.data?.metadata?.title,
  markdownPreview: result?.data?.markdown?.slice(0, 400) || null,
  linkCount: Array.isArray(result?.data?.links) ? result.data.links.length : 0
}, null, 2));
