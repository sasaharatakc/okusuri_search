import { FirecrawlClient } from "../src/firecrawl/client.mjs";

const url = process.argv[2];

if (!url) {
  console.error("Usage: node scripts/firecrawl-crawl.mjs <url>");
  process.exit(1);
}

const client = new FirecrawlClient();
const started = await client.startCrawl({
  url,
  limit: 20,
  maxDepth: 2,
  scrapeOptions: {
    formats: ["markdown"],
    onlyMainContent: true,
    timeout: 60000
  }
});

const completed = await client.pollCrawl(started.id, {
  intervalMs: 3000,
  timeoutMs: 180000
});

console.log(JSON.stringify({
  id: started.id,
  status: completed.status,
  total: completed.total,
  completed: completed.completed,
  creditsUsed: completed.creditsUsed
}, null, 2));
