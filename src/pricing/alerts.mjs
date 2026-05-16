function buildSlackText(failure) {
  const lines = [
    "*Price scrape failed*",
    `vendor: ${failure.vendorName || failure.vendorId}`,
    `product: ${failure.productName || failure.productId}`,
    `url: ${failure.sourceUrl}`,
    `engine: ${failure.engine}`,
    `error: ${failure.message}`
  ];

  if (failure.selectorConfigName) {
    lines.push(`selector config: ${failure.selectorConfigName}`);
  }

  return lines.join("\n");
}

export async function notifyScrapeFailure(failure) {
  const webhookUrl = process.env.SCRAPE_ALERT_SLACK_WEBHOOK_URL || process.env.SLACK_WEBHOOK_URL;

  if (!webhookUrl) {
    return {
      skipped: true,
      reason: "slack_webhook_not_configured"
    };
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      text: `Price scrape failed for ${failure.vendorName || failure.vendorId}`,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: buildSlackText(failure)
          }
        }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(`Slack webhook failed with ${response.status}`);
  }

  return {
    skipped: false,
    status: response.status
  };
}
