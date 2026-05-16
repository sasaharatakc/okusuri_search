import test from "node:test";
import assert from "node:assert/strict";
import {
  getAdminCrawlJobDetailData,
  getAdminCrawlJobsData,
  getAdminDashboardData,
  getAdminPriceEventsData
} from "../src/admin/repository.mjs";

test("admin dashboard falls back with recent jobs and events", async () => {
  const result = await getAdminDashboardData();

  assert.equal(result.dataSource, "fallback");
  assert.ok(result.summary.products > 0);
  assert.ok(result.recentCrawlJobs.length > 0);
  assert.ok(result.recentPriceEvents.length > 0);
  assert.ok(result.matchingQueue.length > 0);
});

test("admin crawl jobs list falls back", async () => {
  const result = await getAdminCrawlJobsData();

  assert.equal(result.dataSource, "fallback");
  assert.ok(result.jobs.length > 0);
  assert.ok(result.jobs[0].engineSummary);
});

test("admin crawl job detail falls back with items", async () => {
  const result = await getAdminCrawlJobDetailData("crawl-2026-05-12-02");

  assert.equal(result.dataSource, "fallback");
  assert.equal(result.job.id, "crawl-2026-05-12-02");
  assert.ok(result.items.length > 0);
});

test("admin price events falls back", async () => {
  const result = await getAdminPriceEventsData();

  assert.equal(result.dataSource, "fallback");
  assert.ok(result.events.length > 0);
  assert.equal(typeof result.events[0].vendorName, "string");
});
