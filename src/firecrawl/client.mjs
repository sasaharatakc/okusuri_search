const DEFAULT_BASE_URL = process.env.FIRECRAWL_BASE_URL || "https://api.firecrawl.dev";

function buildHeaders(apiKey) {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`
  };
}

async function parseResponse(response) {
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { rawText: text };
    }
  }

  if (!response.ok) {
    const error = new Error(data?.error || data?.message || `Firecrawl request failed with ${response.status}`);
    error.status = response.status;
    error.payload = data;
    throw error;
  }

  return data;
}

export class FirecrawlClient {
  constructor({
    apiKey = process.env.FIRECRAWL_API_KEY,
    baseUrl = DEFAULT_BASE_URL,
    fetchImpl = globalThis.fetch
  } = {}) {
    if (!apiKey) {
      throw new Error("FIRECRAWL_API_KEY is not set.");
    }

    if (typeof fetchImpl !== "function") {
      throw new Error("A fetch implementation is required.");
    }

    this.apiKey = apiKey;
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.fetchImpl = fetchImpl;
  }

  async request(path, { method = "GET", body } = {}) {
    const url = `${this.baseUrl}${path}`;
    const response = await this.fetchImpl(url, {
      method,
      headers: buildHeaders(this.apiKey),
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    return parseResponse(response);
  }

  async scrape(body) {
    return this.request("/v2/scrape", { method: "POST", body });
  }

  async map(body) {
    return this.request("/v2/map", { method: "POST", body });
  }

  async startCrawl(body) {
    return this.request("/v2/crawl", { method: "POST", body });
  }

  async getCrawlStatus(id) {
    return this.request(`/v2/crawl/${id}`);
  }

  async pollCrawl(id, { intervalMs = 3000, timeoutMs = 180000 } = {}) {
    const startedAt = Date.now();

    while (Date.now() - startedAt < timeoutMs) {
      const result = await this.getCrawlStatus(id);

      if (result.status === "completed") {
        return result;
      }

      if (result.status === "failed") {
        const error = new Error(`Firecrawl crawl ${id} failed.`);
        error.payload = result;
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error(`Timed out waiting for Firecrawl crawl ${id}.`);
  }
}
