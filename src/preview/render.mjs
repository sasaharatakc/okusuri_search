import {
  getAdminSummary,
  getCategories,
  getCategoryBySlug,
  getCategoryGroups,
  getCrawlJobs,
  getFeaturedProducts,
  getMatchingQueue,
  getPriceEvents,
  getProductBySlug,
  getProductsByCategorySlug,
  getRelatedProducts
} from "./mock-data.mjs";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatCurrency(value) {
  if (value === null || value === undefined) {
    return "掲載準備中";
  }

  return new Intl.NumberFormat("ja-JP", {
    style: "currency",
    currency: "JPY",
    maximumFractionDigits: 0
  }).format(value);
}

function formatCategoryPrice(value) {
  return value === null ? "掲載準備中" : formatCurrency(value);
}

function vendorBadge(status) {
  if (status === "price-drop") {
    return "値下げ多め";
  }
  if (status === "slow-delivery") {
    return "配送差あり";
  }
  return "安定取得";
}

function renderCategoryNav(currentSlug = "") {
  return getCategories().map((category) => `
    <a class="category-link ${currentSlug === category.slug ? "is-active" : ""}" href="/categories/${escapeHtml(category.slug)}">
      <span class="category-short">${escapeHtml(category.shortLabel)}</span>
      <span>${escapeHtml(category.label)}</span>
      <strong>${category.productCount}</strong>
    </a>
  `).join("");
}

function renderTopLinks() {
  return `
    <a href="/">トップ</a>
    <a href="/search">検索一覧</a>
    <a href="/categories/ed">カテゴリ</a>
    <a href="/products/tadalafil-20mg-20-tabs">価格比較</a>
    <a href="/admin">管理画面</a>
  `;
}

function layout({
  title,
  body,
  currentCategorySlug = "",
  description = "Personal Import Price Monitor preview"
}) {
  return `<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="stylesheet" href="/assets/app.css" />
  </head>
  <body>
    <header class="site-header">
      <div class="utility-bar">
        <div class="shell utility-inner">
          <div>参考 UI: 価格.com の「カテゴリ導線」「一覧優先」「最安値表示」の考え方を医療品比較向けに再構成</div>
          <div class="utility-links">
            <a href="/api/products">公開 API</a>
            <a href="/api/categories">カテゴリ API</a>
            <a href="/api/admin/dashboard">管理 API</a>
          </div>
        </div>
      </div>
      <div class="shell masthead">
        <a class="brand" href="/">
          <div class="brand-mark"></div>
          <div class="brand-copy">
            <strong>Price Monitor</strong>
            <span>個人輸入薬の価格比較</span>
          </div>
        </a>
        <form class="masthead-search" action="/search" method="get">
          <input name="q" value="" placeholder="商品名・成分名・カテゴリで検索" />
          <button type="submit">検索</button>
        </form>
      </div>
      <div class="top-links">
        <div class="shell top-links-inner">
          ${renderTopLinks()}
        </div>
      </div>
      <div class="category-strip">
        <div class="shell category-strip-inner">
          ${renderCategoryNav(currentCategorySlug)}
        </div>
      </div>
    </header>
    <main>
      <div class="shell">${body}</div>
    </main>
    <footer class="site-footer">
      <div class="shell site-footer-inner">
        <div>Mock preview for product and category information design.</div>
        <div class="footer-links">
          <a href="/health">ヘルスチェック</a>
          <a href="/search?q=AGA">AGA一覧</a>
          <a href="/categories/beauty">美容カテゴリ</a>
        </div>
      </div>
    </footer>
  </body>
</html>`;
}

function renderBreadcrumbs(items) {
  return `
    <nav class="breadcrumbs">
      ${items.map((item) => item.href
        ? `<a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`
        : `<span>${escapeHtml(item.label)}</span>`).join("<span> &gt; </span>")}
    </nav>
  `;
}

function renderCategorySummaryCards(categories) {
  return categories.map((category) => `
    <a class="summary-card" href="/categories/${escapeHtml(category.slug)}">
      <div class="summary-card-top">
        <span class="summary-chip">${escapeHtml(category.shortLabel)}</span>
        <strong>${escapeHtml(category.label)}</strong>
      </div>
      <p>${escapeHtml(category.description)}</p>
      <div class="summary-card-bottom">
        <span>${category.productCount}商品</span>
        <strong>${formatCategoryPrice(category.lowestPrice)}</strong>
      </div>
    </a>
  `).join("");
}

function renderCategoryTableRows(products) {
  return products.map((product) => `
    <tr>
      <td class="product-col">
        <a class="product-link" href="/products/${escapeHtml(product.slug)}">${escapeHtml(product.name)}</a>
        <div class="row-sub">${escapeHtml(product.genericName)} / ${escapeHtml(product.strength)} / ${escapeHtml(product.packageSize)}</div>
      </td>
      <td class="price-col">
        <strong>${formatCurrency(product.lowestOffer.totalPrice)}</strong>
        <div class="row-sub">本体 ${formatCurrency(product.lowestOffer.itemPrice)} / 送料 ${formatCurrency(product.lowestOffer.shippingPrice)}</div>
      </td>
      <td>${product.offers.length}店</td>
      <td>${escapeHtml(product.lowestOffer.eta)}</td>
      <td>${escapeHtml(product.latestUpdatedAt)}</td>
    </tr>
  `).join("");
}

function renderCategorySection(category, products) {
  return `
    <section class="catalog-section">
      <div class="catalog-header">
        <div>
          <div class="section-eyebrow">${escapeHtml(category.shortLabel)}</div>
          <h2>${escapeHtml(category.label)}</h2>
          <p>${escapeHtml(category.description)}</p>
        </div>
        <a class="catalog-more" href="/categories/${escapeHtml(category.slug)}">カテゴリ一覧へ</a>
      </div>
      <div class="table-card">
        <table class="catalog-table">
          <thead>
            <tr>
              <th>商品</th>
              <th>参考最安価格</th>
              <th>比較店舗数</th>
              <th>配送目安</th>
              <th>最終更新</th>
            </tr>
          </thead>
          <tbody>
            ${renderCategoryTableRows(products)}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderDealRows(products) {
  return products.map((product, index) => `
    <tr>
      <td class="rank-cell">${index + 1}</td>
      <td>${escapeHtml(product.categoryLabel)}</td>
      <td class="product-col">
        <a class="product-link" href="/products/${escapeHtml(product.slug)}">${escapeHtml(product.name)}</a>
        <div class="row-sub">${escapeHtml(product.summary)}</div>
      </td>
      <td class="price-col"><strong>${formatCurrency(product.lowestOffer.totalPrice)}</strong></td>
      <td>${product.alertCount}件</td>
      <td>${escapeHtml(product.latestUpdatedAt)}</td>
    </tr>
  `).join("");
}

function renderSearchGroup(group) {
  return renderCategorySection(group.category, group.products);
}

function renderOfferRows(product) {
  const offers = [...product.offers].sort((left, right) => left.totalPrice - right.totalPrice);
  return offers.map((offer, index) => `
    <tr class="${index === 0 ? "is-best" : ""}">
      <td class="shop-col">
        <a class="shop-link" href="${escapeHtml(offer.sourceUrl)}">${escapeHtml(offer.vendor.name)}</a>
        <div class="row-sub">${escapeHtml(offer.vendor.country)} / ${escapeHtml(offer.dispatch)}</div>
        <div class="badge-row">
          ${offer.badges.map((badge) => `<span class="tiny-badge">${escapeHtml(badge)}</span>`).join("")}
        </div>
      </td>
      <td>${formatCurrency(offer.itemPrice)}</td>
      <td>${formatCurrency(offer.shippingPrice)}</td>
      <td class="price-col"><strong>${formatCurrency(offer.totalPrice)}</strong></td>
      <td>${escapeHtml(offer.stockStatus)}</td>
      <td>${escapeHtml(offer.eta)}</td>
      <td>${escapeHtml(offer.updatedAt)}</td>
    </tr>
  `).join("");
}

function renderPriceChart(history) {
  const max = Math.max(...history.map((entry) => entry.total));
  return history.map((entry) => {
    const height = Math.max(20, Math.round((entry.total / max) * 180));
    return `
      <div class="bar">
        <div class="bar-value">${formatCurrency(entry.total)}</div>
        <div class="bar-shape" style="height:${height}px"></div>
        <div class="bar-label">${escapeHtml(entry.date)}</div>
      </div>
    `;
  }).join("");
}

function renderRelatedRows(products) {
  return products.map((product) => `
    <tr>
      <td class="product-col">
        <a class="product-link" href="/products/${escapeHtml(product.slug)}">${escapeHtml(product.name)}</a>
      </td>
      <td class="price-col"><strong>${formatCurrency(product.lowestOffer.totalPrice)}</strong></td>
      <td>${product.offers.length}店</td>
      <td>${escapeHtml(product.latestUpdatedAt)}</td>
    </tr>
  `).join("");
}

function renderComparisonNotes(product) {
  return `
    <div class="note-box">
      <h3>比較条件</h3>
      <ul>
        <li>表示価格は送料込み総額を基準に並べています。</li>
        <li>在庫、配送目安、価格は常に変動するため、購入前に販売元ページで最終確認が必要です。</li>
        <li>${escapeHtml(product.warning)}</li>
      </ul>
    </div>
  `;
}

export function renderHomePage() {
  const categories = getCategories();
  const featuredProducts = getFeaturedProducts();

  return layout({
    title: "公開トップ | Price Monitor",
    body: `
      <section class="hero-grid">
        <div class="hero-main">
          <div class="section-eyebrow">医療品カテゴリから探す</div>
          <h1>最安値だけでなく、<br />送料・在庫・更新時刻まで比較。</h1>
          <p>
            価格.com の一覧性を参考にしながら、医療品向けに「送料込み総額」「配送条件」「注意事項」を
            近くに置いた比較 UI にしています。
          </p>
          <form class="hero-search" action="/search" method="get">
            <input name="q" value="" placeholder="例: タダラフィル、AGA、ハイドロキノン" />
            <button type="submit">商品を探す</button>
          </form>
          <div class="quick-links">
            <a href="/categories/ed">ED治療</a>
            <a href="/categories/aga">AGA・育毛</a>
            <a href="/categories/beauty">美容・皮膚</a>
          </div>
        </div>
        <aside class="hero-side">
          <h2>カテゴリ早見表</h2>
          <div class="summary-grid">
            ${renderCategorySummaryCards(categories)}
          </div>
        </aside>
      </section>

      <section class="catalog-block">
        <div class="block-header">
          <div>
            <div class="section-eyebrow">カテゴリ別比較</div>
            <h2>医療品カテゴリごとに並び替え</h2>
          </div>
          <a class="text-link" href="/search">全商品一覧を見る</a>
        </div>
        ${categories.map((category) => renderCategorySection(category, getProductsByCategorySlug(category.slug))).join("")}
      </section>

      <section class="catalog-block">
        <div class="block-header">
          <div>
            <div class="section-eyebrow">注目ランキング</div>
            <h2>通知登録が多い比較商品</h2>
          </div>
        </div>
        <div class="table-card">
          <table class="catalog-table compact">
            <thead>
              <tr>
                <th>#</th>
                <th>カテゴリ</th>
                <th>商品</th>
                <th>参考最安価格</th>
                <th>通知登録数</th>
                <th>最終更新</th>
              </tr>
            </thead>
            <tbody>
              ${renderDealRows(featuredProducts)}
            </tbody>
          </table>
        </div>
      </section>
    `
  });
}

export function renderSearchPage(query = "", categorySlug = "") {
  const activeCategory = categorySlug ? getCategoryBySlug(categorySlug) : null;
  const groups = getCategoryGroups(query, categorySlug);
  const total = groups.reduce((sum, group) => sum + group.products.length, 0);

  return layout({
    title: `検索結果 | ${query || "全商品"}`,
    currentCategorySlug: categorySlug,
    body: `
      ${renderBreadcrumbs([
        { label: "トップ", href: "/" },
        { label: "検索結果" }
      ])}
      <section class="page-heading">
        <div>
          <div class="section-eyebrow">検索結果</div>
          <h1>${escapeHtml(query || (activeCategory ? activeCategory.label : "全商品一覧"))}</h1>
          <p>${total} 件の候補をカテゴリ単位で表示しています。</p>
        </div>
        <form class="hero-search slim" action="/search" method="get">
          <input name="q" value="${escapeHtml(query)}" placeholder="商品名、成分名、カテゴリ" />
          <button type="submit">再検索</button>
        </form>
      </section>
      <div class="filter-row">
        <a class="filter-chip ${activeCategory ? "" : "is-active"}" href="/search?q=${encodeURIComponent(query)}">全カテゴリ</a>
        ${getCategories().map((category) => `
          <a class="filter-chip ${activeCategory?.slug === category.slug ? "is-active" : ""}" href="/search?q=${encodeURIComponent(query)}&category=${escapeHtml(category.slug)}">
            ${escapeHtml(category.label)}
          </a>
        `).join("")}
      </div>
      ${
        groups.length
          ? groups.map((group) => renderSearchGroup(group)).join("")
          : `<div class="empty-box">該当する比較商品が見つかりませんでした。</div>`
      }
    `
  });
}

export function renderCategoryPage(slug) {
  const category = getCategoryBySlug(slug);
  if (!category) {
    return null;
  }

  const products = getProductsByCategorySlug(slug);
  return layout({
    title: `${category.label} | カテゴリ比較`,
    currentCategorySlug: slug,
    body: `
      ${renderBreadcrumbs([
        { label: "トップ", href: "/" },
        { label: "医療品カテゴリ", href: "/search" },
        { label: category.label }
      ])}
      <section class="page-heading category-heading">
        <div>
          <div class="section-eyebrow">${escapeHtml(category.shortLabel)}</div>
          <h1>${escapeHtml(category.label)}</h1>
          <p>${escapeHtml(category.description)}</p>
        </div>
        <div class="category-meta">
          <div class="meta-card">
            <span>掲載商品数</span>
            <strong>${category.productCount}</strong>
          </div>
          <div class="meta-card">
            <span>参考最安価格</span>
            <strong>${formatCategoryPrice(category.lowestPrice)}</strong>
          </div>
        </div>
      </section>
      ${renderCategorySection(category, products)}
    `
  });
}

export function renderProductPage(slug) {
  const product = getProductBySlug(slug);
  if (!product) {
    return null;
  }

  const relatedProducts = getRelatedProducts(slug);

  return layout({
    title: `${product.name} | 商品比較`,
    currentCategorySlug: product.categorySlug,
    body: `
      ${renderBreadcrumbs([
        { label: "トップ", href: "/" },
        { label: product.categoryLabel, href: `/categories/${product.categorySlug}` },
        { label: product.name }
      ])}
      <section class="product-hero">
        <div class="product-overview">
          <div class="section-eyebrow">${escapeHtml(product.categoryLabel)}</div>
          <h1>${escapeHtml(product.name)}</h1>
          <p>${escapeHtml(product.summary)}</p>
          <div class="spec-row">
            <span>${escapeHtml(product.genericName)}</span>
            <span>${escapeHtml(product.strength)}</span>
            <span>${escapeHtml(product.packageSize)}</span>
            <span>${product.offers.length}店比較</span>
          </div>
        </div>
        <aside class="price-focus">
          <div class="price-label">参考最安価格</div>
          <div class="price-amount">${formatCurrency(product.lowestOffer.totalPrice)}</div>
          <div class="price-note">
            ${escapeHtml(product.lowestOffer.vendor.name)} / 本体 ${formatCurrency(product.lowestOffer.itemPrice)} / 送料 ${formatCurrency(product.lowestOffer.shippingPrice)}
          </div>
          <div class="price-update">最終更新: ${escapeHtml(product.latestUpdatedAt)}</div>
        </aside>
      </section>

      <div class="tab-row">
        <a class="tab-link is-active" href="/products/${escapeHtml(product.slug)}">価格比較</a>
        <a class="tab-link" href="/products/${escapeHtml(product.slug)}/history">価格推移</a>
        <a class="tab-link" href="/categories/${escapeHtml(product.categorySlug)}">カテゴリ一覧</a>
      </div>

      <section class="catalog-section">
        <div class="catalog-header">
          <div>
            <div class="section-eyebrow">価格比較表</div>
            <h2>${escapeHtml(product.name)} の価格比較</h2>
            <p>価格.com の比較表を参考にしつつ、送料込み総額と更新時刻を目立たせています。</p>
          </div>
        </div>
        <div class="table-card">
          <table class="catalog-table">
            <thead>
              <tr>
                <th>販売元</th>
                <th>本体価格</th>
                <th>送料</th>
                <th>総額</th>
                <th>在庫</th>
                <th>配送目安</th>
                <th>最終更新</th>
              </tr>
            </thead>
            <tbody>
              ${renderOfferRows(product)}
            </tbody>
          </table>
        </div>
      </section>

      <section class="product-grid">
        <div class="chart-card">
          <div class="catalog-header">
            <div>
              <div class="section-eyebrow">価格推移</div>
              <h2>7日間の総額推移</h2>
            </div>
          </div>
          <div class="chart">
            ${renderPriceChart(product.priceHistory)}
          </div>
        </div>
        ${renderComparisonNotes(product)}
      </section>

      <section class="catalog-section">
        <div class="catalog-header">
          <div>
            <div class="section-eyebrow">関連商品</div>
            <h2>${escapeHtml(product.categoryLabel)} の近い比較商品</h2>
          </div>
        </div>
        <div class="table-card">
          <table class="catalog-table compact">
            <thead>
              <tr>
                <th>商品</th>
                <th>参考最安価格</th>
                <th>比較店舗数</th>
                <th>最終更新</th>
              </tr>
            </thead>
            <tbody>
              ${renderRelatedRows(relatedProducts)}
            </tbody>
          </table>
        </div>
      </section>
    `
  });
}

export function renderProductHistoryPage(slug) {
  const product = getProductBySlug(slug);
  if (!product) {
    return null;
  }

  return layout({
    title: `${product.name} | 価格推移`,
    currentCategorySlug: product.categorySlug,
    body: `
      ${renderBreadcrumbs([
        { label: "トップ", href: "/" },
        { label: product.categoryLabel, href: `/categories/${product.categorySlug}` },
        { label: product.name, href: `/products/${product.slug}` },
        { label: "価格推移" }
      ])}
      <section class="page-heading">
        <div>
          <div class="section-eyebrow">価格推移</div>
          <h1>${escapeHtml(product.name)} の価格推移</h1>
          <p>時系列だけを確認したい場合の独立ページです。</p>
        </div>
        <a class="catalog-more" href="/products/${escapeHtml(product.slug)}">価格比較へ戻る</a>
      </section>
      <section class="chart-card">
        <div class="chart">
          ${renderPriceChart(product.priceHistory)}
        </div>
      </section>
    `
  });
}

export function renderAdminDashboardPage() {
  const summary = getAdminSummary();
  const jobs = getCrawlJobs();
  const events = getPriceEvents();
  const queue = getMatchingQueue();

  return layout({
    title: "管理ダッシュボード | Price Monitor",
    body: `
      <section class="page-heading">
        <div>
          <div class="section-eyebrow">管理ダッシュボード</div>
          <h1>運営ダッシュボード</h1>
          <p>取得状況、差分、マッチング保留を一覧密度高めに確認する画面です。</p>
        </div>
      </section>
      <section class="admin-kpis">
        <div class="meta-card"><span>公開商品</span><strong>${summary.products}</strong></div>
        <div class="meta-card"><span>有効業者</span><strong>${summary.vendors}</strong></div>
        <div class="meta-card"><span>実行中ジョブ</span><strong>${summary.runningJobs}</strong></div>
        <div class="meta-card"><span>保留マッチ</span><strong>${summary.pendingMatches}</strong></div>
      </section>
      <section class="product-grid">
        <div class="note-box">
          <h3>直近の Firecrawl ジョブ</h3>
          <ul>
            ${jobs.map((job) => `<li>${escapeHtml(job.id)} / ${escapeHtml(job.vendor.name)} / ${job.successCount}-${job.requestedCount} / ${escapeHtml(job.status)}</li>`).join("")}
          </ul>
        </div>
        <div class="note-box">
          <h3>マッチング保留</h3>
          <ul>
            ${queue.map((item) => `<li>${escapeHtml(item.sourceName)} → ${escapeHtml(item.suggestedProduct)} / 信頼度 ${item.confidence}%</li>`).join("")}
          </ul>
        </div>
      </section>
      <section class="catalog-section">
        <div class="catalog-header">
          <div>
            <div class="section-eyebrow">価格差分</div>
            <h2>直近の価格更新</h2>
          </div>
          <a class="catalog-more" href="/admin/price-events">一覧へ</a>
        </div>
        <div class="table-card">
          <table class="catalog-table compact">
            <thead>
              <tr>
                <th>時刻</th>
                <th>商品</th>
                <th>業者</th>
                <th>イベント</th>
                <th>前回</th>
                <th>現在</th>
              </tr>
            </thead>
            <tbody>
              ${events.map((event) => `
                <tr>
                  <td>${escapeHtml(event.changedAt)}</td>
                  <td><a class="product-link" href="/products/${escapeHtml(event.productSlug)}">${escapeHtml(event.productName)}</a></td>
                  <td>${escapeHtml(event.vendor.name)}</td>
                  <td>${escapeHtml(event.type)}</td>
                  <td>${formatCurrency(event.previousTotal)}</td>
                  <td>${formatCurrency(event.currentTotal)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `
  });
}

export function renderAdminPriceEventsPage() {
  const events = getPriceEvents();
  return layout({
    title: "価格差分一覧 | Price Monitor",
    body: `
      <section class="page-heading">
        <div>
          <div class="section-eyebrow">価格差分一覧</div>
          <h1>価格差分一覧</h1>
          <p>他社価格の更新を一覧密度高めに確認する画面です。</p>
        </div>
      </section>
      <div class="table-card">
        <table class="catalog-table compact">
          <thead>
            <tr>
              <th>ID</th>
              <th>時刻</th>
              <th>商品</th>
              <th>業者</th>
              <th>種別</th>
              <th>差分</th>
            </tr>
          </thead>
          <tbody>
            ${events.map((event) => `
              <tr>
                <td>${escapeHtml(event.id)}</td>
                <td>${escapeHtml(event.changedAt)}</td>
                <td><a class="product-link" href="/products/${escapeHtml(event.productSlug)}">${escapeHtml(event.productName)}</a></td>
                <td>${escapeHtml(event.vendor.name)}</td>
                <td>${escapeHtml(event.type)}</td>
                <td>${event.type === "stock_changed" ? "在庫変化" : `${event.diffPercent}%`}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `
  });
}

export function renderNotFoundPage() {
  return layout({
    title: "Not Found",
    body: `
      <div class="empty-box">
        <h1>ページが見つかりません</h1>
        <p>カテゴリ一覧または公開トップから確認してください。</p>
      </div>
    `
  });
}
