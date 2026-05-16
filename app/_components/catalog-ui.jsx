import Link from "next/link";

export function formatCurrency(value) {
  if (value === null || value === undefined) {
    return "掲載準備中";
  }

  return new Intl.NumberFormat("ja-JP", {
    style: "currency",
    currency: "JPY",
    maximumFractionDigits: 0
  }).format(value);
}

export function formatUnitPrice(value, unitLabel = "錠") {
  if (value === null || value === undefined) {
    return "未計算";
  }

  return `${new Intl.NumberFormat("ja-JP", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1
  }).format(value)}円/${unitLabel || "錠"}`;
}

export function formatObservedAt(value) {
  if (!value) {
    return "未取得";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

export function SearchForm({ defaultQuery = "", compact = false }) {
  return (
    <form action="/search" className={`search-form ${compact ? "is-compact" : ""}`} method="get">
      <input
        defaultValue={defaultQuery}
        name="q"
        placeholder="商品名・成分名・カテゴリで検索"
      />
      <button type="submit">検索</button>
    </form>
  );
}

export function SourceBadge({ dataSource }) {
  return (
    <span className="source-badge">
      {dataSource === "database" ? "DB mode" : "Fallback mode"}
    </span>
  );
}

export function ProductThumb({ product, size = "small" }) {
  return (
    <div className={`product-thumb product-thumb-${size}`}>
      <img alt={product.name} loading="lazy" src={product.imageUrl} />
    </div>
  );
}

export function CatalogShell({ categories, currentCategorySlug = "", searchQuery = "", children }) {
  return (
    <>
      <header className="site-header">
        <div className="utility-bar">
          <div className="shell utility-inner">
            <div>Phase 2: 商品詳細 / 検索 / 価格推移 / 商品画像の自動反映</div>
            <div className="utility-links">
              <Link href="/admin">管理画面</Link>
              <Link href="/api/categories">カテゴリ API</Link>
              <Link href="/api/products">商品 API</Link>
              <Link href="/api/admin/dashboard">管理 API</Link>
            </div>
          </div>
        </div>
        <div className="shell masthead">
          <Link className="brand" href="/">
            <div className="brand-mark" />
            <div className="brand-copy">
              <strong>Price Monitor</strong>
              <span>個人輸入薬の価格比較</span>
            </div>
          </Link>
          <SearchForm defaultQuery={searchQuery} />
        </div>
        <div className="top-links">
          <div className="shell top-links-inner">
            <Link href="/">トップ</Link>
            <Link href="/search">検索一覧</Link>
            <Link href="/categories/ed">ED治療</Link>
            <Link href="/categories/aga">AGA・育毛</Link>
            <Link href="/categories/beauty">美容・皮膚</Link>
          </div>
        </div>
        <div className="shell category-strip-inner">
          {categories.map((category) => (
            <Link
              className={`category-link ${currentCategorySlug === category.slug ? "is-active" : ""}`}
              href={`/categories/${category.slug}`}
              key={category.slug}
            >
              <span className="category-short">{category.shortLabel}</span>
              <span>{category.label}</span>
              <strong>{category.productCount}</strong>
            </Link>
          ))}
        </div>
      </header>
      <main>
        <div className="shell page">{children}</div>
      </main>
      <footer className="site-footer">
        <div className="shell site-footer-inner">
          <div>Database-backed category catalog with browser-ready acquisition layer.</div>
          <div className="footer-links">
            <Link href="/api/categories">カテゴリ JSON</Link>
            <Link href="/api/products">商品 JSON</Link>
            <Link href="/admin">管理画面</Link>
            <Link href="/search">検索</Link>
          </div>
        </div>
      </footer>
    </>
  );
}

export function Breadcrumbs({ items }) {
  return (
    <nav className="breadcrumbs">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`}>
          {item.href ? <Link href={item.href}>{item.label}</Link> : item.label}
          {index < items.length - 1 ? " > " : ""}
        </span>
      ))}
    </nav>
  );
}

export function CategorySummaryGrid({ categories }) {
  return (
    <div className="summary-grid">
      {categories.map((category) => (
        <Link className="summary-card" href={`/categories/${category.slug}`} key={category.slug}>
          <div className="summary-card-top">
            <span className="summary-chip">{category.shortLabel}</span>
            <strong>{category.label}</strong>
          </div>
          <p>{category.description}</p>
          <div className="summary-card-bottom">
            <span>{category.productCount}商品</span>
            <strong>{formatCurrency(category.lowestPrice)}</strong>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function CategoryTable({ products }) {
  return (
    <div className="table-card">
      <table className="catalog-table">
        <thead>
          <tr>
            <th>商品</th>
            <th>参考最安価格</th>
            <th>比較店舗数</th>
            <th>最終更新</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.slug}>
              <td>
                <div className="product-cell">
                  <ProductThumb product={product} />
                  <div>
                    <Link className="product-link" href={`/products/${product.slug}`}>{product.name}</Link>
                    <div className="row-sub">
                      {product.genericName} / {product.strengthText || "規格未設定"} / {product.packageSizeText || "容量未設定"}
                    </div>
                  </div>
                </div>
              </td>
              <td className="price-col">
                <strong>{formatCurrency(product.lowestTotalPrice)}</strong>
              </td>
              <td>{product.shopCount}店</td>
              <td>{formatObservedAt(product.latestObservedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
