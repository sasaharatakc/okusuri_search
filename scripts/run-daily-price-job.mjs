import path from "node:path";
import { deliverQueuedNotifications, queueNotificationsForEvents } from "../src/notifications/service.mjs";
import { notifyScrapeFailure } from "../src/pricing/alerts.mjs";
import { persistCrawlRuns } from "../src/pricing/crawl-log-sync.mjs";
import { persistScrapeRun } from "../src/pricing/db-sync.mjs";
import { runDailyPriceJob } from "../src/pricing/job.mjs";
import { PriceScrapeClient } from "../src/pricing/scrape-client.mjs";

const configPath = process.env.PRICE_CONFIG_PATH || path.resolve("config/vendors.json");
const outputRoot = process.env.PRICE_OUTPUT_ROOT || path.resolve("var");
const client = new PriceScrapeClient();

try {
  const result = await runDailyPriceJob({
    client,
    configPath,
    outputRoot,
    onScrapeFailure: async (failure) => {
      try {
        await notifyScrapeFailure(failure);
      } catch (error) {
        console.error(JSON.stringify({
          type: "scrape_failure_alert_error",
          failure,
          message: error.message
        }));
      }
    }
  });

  const dbSync = process.env.PRICE_DB_SYNC === "false"
    ? { skipped: true, reason: "disabled_by_env" }
    : await persistScrapeRun({
        config: result.config,
        observations: result.observations,
        scrapeResults: result.scrapeResults
      });

  const notificationQueue = dbSync.skipped
    ? { skipped: true, reason: "db_sync_skipped" }
    : await queueNotificationsForEvents({
        events: dbSync.events
      });

  const crawlLogSync = dbSync.skipped
    ? { skipped: true, reason: "db_sync_skipped" }
    : await persistCrawlRuns({
        config: result.config,
        startedAt: result.startedAt,
        finishedAt: result.runAt,
        scrapeResults: result.scrapeResults,
        scrapeFailures: result.scrapeFailures
      });

  const notificationDelivery = notificationQueue.skipped
    ? { skipped: true, reason: "queue_skipped" }
    : await deliverQueuedNotifications();

  console.log(JSON.stringify({
    runAt: result.runAt,
    observationCount: result.observationCount,
    eventCount: result.eventCount,
    failureCount: result.failureCount,
    outputRoot: result.outputRoot,
    dbSync: {
      skipped: dbSync.skipped,
      reason: dbSync.reason,
      insertedObservations: dbSync.insertedObservations,
      updatedProducts: dbSync.updatedProducts,
      upsertedListings: dbSync.upsertedListings,
      insertedEvents: dbSync.insertedEvents
    },
    crawlLogSync,
    notificationQueue,
    notificationDelivery
  }, null, 2));
} finally {
  await client.close();
}
