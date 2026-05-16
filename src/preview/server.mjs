import http from "node:http";
import { URL } from "node:url";
import {
  getAdminSummary,
  getCategories,
  getCategoryBySlug,
  getProductBySlug,
  getProductsByCategorySlug,
  getSiteSnapshot,
  searchProducts
} from "./mock-data.mjs";
import {
  renderAdminDashboardPage,
  renderAdminPriceEventsPage,
  renderCategoryPage,
  renderHomePage,
  renderNotFoundPage,
  renderProductHistoryPage,
  renderProductPage,
  renderSearchPage
} from "./render.mjs";
import { appStyles } from "./styles.mjs";

function toJsonBody(payload) {
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function resolvePreviewRoute(requestUrl) {
  const url = new URL(requestUrl, "http://127.0.0.1");
  const pathname = url.pathname;
  const query = url.searchParams.get("q") || "";
  const categorySlug = url.searchParams.get("category") || "";

  if (pathname === "/assets/app.css") {
    return {
      statusCode: 200,
      contentType: "text/css; charset=utf-8",
      body: appStyles
    };
  }

  if (pathname === "/health") {
    return {
      statusCode: 200,
      contentType: "application/json; charset=utf-8",
      body: toJsonBody({ ok: true, service: "preview-server" })
    };
  }

  if (pathname === "/api/categories") {
    return {
      statusCode: 200,
      contentType: "application/json; charset=utf-8",
      body: toJsonBody({
        count: getCategories().length,
        categories: getCategories()
      })
    };
  }

  if (pathname.startsWith("/api/categories/")) {
    const slug = pathname.replace("/api/categories/", "");
    const category = getCategoryBySlug(slug);
    if (!category) {
      return {
        statusCode: 404,
        contentType: "application/json; charset=utf-8",
        body: toJsonBody({ error: "Not found" })
      };
    }
    return {
      statusCode: 200,
      contentType: "application/json; charset=utf-8",
      body: toJsonBody({
        category,
        products: getProductsByCategorySlug(slug)
      })
    };
  }

  if (pathname === "/api/products") {
    const products = searchProducts(query, categorySlug);
    return {
      statusCode: 200,
      contentType: "application/json; charset=utf-8",
      body: toJsonBody({
        query,
        category: categorySlug || null,
        count: products.length,
        products
      })
    };
  }

  if (pathname.startsWith("/api/products/")) {
    const slug = pathname.replace("/api/products/", "");
    const product = getProductBySlug(slug);
    if (!product) {
      return {
        statusCode: 404,
        contentType: "application/json; charset=utf-8",
        body: toJsonBody({ error: "Not found" })
      };
    }

    return {
      statusCode: 200,
      contentType: "application/json; charset=utf-8",
      body: toJsonBody(product)
    };
  }

  if (pathname === "/api/admin/dashboard") {
    return {
      statusCode: 200,
      contentType: "application/json; charset=utf-8",
      body: toJsonBody({
        summary: getAdminSummary(),
        snapshot: getSiteSnapshot()
      })
    };
  }

  if (pathname === "/") {
    return {
      statusCode: 200,
      contentType: "text/html; charset=utf-8",
      body: renderHomePage()
    };
  }

  if (pathname === "/search") {
    return {
      statusCode: 200,
      contentType: "text/html; charset=utf-8",
      body: renderSearchPage(query, categorySlug)
    };
  }

  if (pathname.startsWith("/categories/")) {
    const slug = pathname.replace("/categories/", "");
    const html = renderCategoryPage(slug);
    return {
      statusCode: html ? 200 : 404,
      contentType: "text/html; charset=utf-8",
      body: html || renderNotFoundPage()
    };
  }

  if (pathname === "/admin") {
    return {
      statusCode: 200,
      contentType: "text/html; charset=utf-8",
      body: renderAdminDashboardPage()
    };
  }

  if (pathname === "/admin/price-events") {
    return {
      statusCode: 200,
      contentType: "text/html; charset=utf-8",
      body: renderAdminPriceEventsPage()
    };
  }

  if (pathname.startsWith("/products/") && pathname.endsWith("/history")) {
    const slug = pathname.replace("/products/", "").replace("/history", "").replace(/\/$/, "");
    const html = renderProductHistoryPage(slug);
    return {
      statusCode: html ? 200 : 404,
      contentType: "text/html; charset=utf-8",
      body: html || renderNotFoundPage()
    };
  }

  if (pathname.startsWith("/products/")) {
    const slug = pathname.replace("/products/", "");
    const html = renderProductPage(slug);
    return {
      statusCode: html ? 200 : 404,
      contentType: "text/html; charset=utf-8",
      body: html || renderNotFoundPage()
    };
  }

  return {
    statusCode: 404,
    contentType: "text/html; charset=utf-8",
    body: renderNotFoundPage()
  };
}

export function createPreviewServer() {
  return http.createServer((request, response) => {
    const resolved = resolvePreviewRoute(request.url || "/");
    response.writeHead(resolved.statusCode, {
      "Content-Type": resolved.contentType
    });
    response.end(resolved.body);
  });
}
