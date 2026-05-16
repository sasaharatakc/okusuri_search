export const appStyles = `
:root {
  --bg: #f7f7f7;
  --panel: #ffffff;
  --line: #d8d8d8;
  --line-strong: #bfc8d2;
  --text: #222222;
  --muted: #666666;
  --link: #1f5fae;
  --link-strong: #14417d;
  --accent: #f39800;
  --accent-soft: #fff3db;
  --accent-deep: #cc6d00;
  --green-soft: #edf7ef;
  --green-line: #b7d8be;
  --header: #ffffff;
  --shadow: 0 8px 24px rgba(20, 44, 72, 0.06);
  --font-ui: "Hiragino Sans", "Yu Gothic", "Segoe UI", sans-serif;
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-ui);
}
a {
  color: var(--link);
  text-decoration: none;
}
a:hover {
  color: var(--link-strong);
  text-decoration: underline;
}
main {
  padding: 18px 0 44px;
}
.shell {
  width: min(1180px, calc(100% - 24px));
  margin: 0 auto;
}
.site-header {
  border-bottom: 1px solid var(--line);
  background: var(--header);
}
.utility-bar {
  background: #f0f4f8;
  border-bottom: 1px solid var(--line);
  font-size: 12px;
  color: var(--muted);
}
.utility-inner,
.masthead,
.top-links-inner,
.category-strip-inner,
.site-footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.utility-inner,
.top-links-inner,
.site-footer-inner {
  padding: 8px 0;
}
.utility-links,
.footer-links,
.quick-links,
.badge-row,
.filter-row,
.top-links-inner {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.utility-links a,
.footer-links a,
.top-links-inner a {
  color: var(--muted);
}
.masthead {
  padding: 16px 0 14px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text);
}
.brand-mark {
  width: 42px;
  height: 42px;
  border-radius: 9px;
  background: linear-gradient(135deg, var(--accent) 0%, #f3b44f 100%);
}
.brand-copy strong {
  display: block;
  color: var(--link-strong);
  font-size: 24px;
  line-height: 1.05;
}
.brand-copy span {
  display: block;
  font-size: 12px;
  color: var(--muted);
}
.masthead-search,
.hero-search {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}
.masthead-search {
  min-width: min(520px, 100%);
}
.masthead-search input,
.hero-search input {
  width: 100%;
  border: 2px solid #c5d2e4;
  border-radius: 4px;
  padding: 12px 12px;
  font-size: 14px;
  background: #fff;
}
.masthead-search button,
.hero-search button {
  border: 1px solid #b35f00;
  background: linear-gradient(180deg, #f7aa22 0%, #ea8d00 100%);
  color: #fff;
  border-radius: 4px;
  padding: 0 16px;
  font-weight: 700;
  cursor: pointer;
}
.top-links {
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
}
.top-links-inner a {
  padding: 10px 0;
  font-size: 14px;
}
.category-strip {
  background: #fff;
}
.category-strip-inner {
  padding: 10px 0;
  overflow-x: auto;
}
.category-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  border: 1px solid var(--line);
  border-radius: 4px;
  background: #fff;
  padding: 8px 12px;
  color: var(--text);
}
.category-link strong {
  color: var(--accent-deep);
  font-size: 12px;
}
.category-link.is-active {
  border-color: var(--link);
  background: #eff6ff;
}
.category-short,
.summary-chip,
.filter-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  border-radius: 99px;
  padding: 4px 9px;
  font-size: 12px;
}
.category-short,
.summary-chip {
  background: #edf3fb;
  color: var(--link-strong);
}
.hero-grid,
.product-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 16px;
}
.hero-main,
.hero-side,
.table-card,
.chart-card,
.note-box,
.meta-card,
.summary-card,
.empty-box {
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
}
.hero-main,
.hero-side,
.chart-card,
.note-box,
.empty-box {
  padding: 20px;
}
.hero-main h1,
.page-heading h1,
.product-overview h1 {
  margin: 0 0 12px;
  line-height: 1.2;
  font-size: clamp(30px, 5vw, 44px);
}
.hero-main p,
.page-heading p,
.catalog-header p,
.product-overview p,
.summary-card p,
.row-sub,
.price-note,
.price-update {
  color: var(--muted);
}
.section-eyebrow {
  color: var(--accent-deep);
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 8px;
}
.hero-search {
  margin-top: 18px;
}
.quick-links {
  margin-top: 14px;
}
.quick-links a {
  color: var(--link-strong);
  font-weight: 700;
}
.summary-grid,
.admin-kpis {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.summary-card {
  padding: 14px;
  color: var(--text);
}
.summary-card-top,
.summary-card-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.summary-card p {
  min-height: 54px;
  margin: 10px 0;
  font-size: 13px;
}
.summary-card strong,
.meta-card strong,
.price-amount {
  color: var(--accent-deep);
}
.catalog-block,
.catalog-section {
  margin-top: 24px;
}
.block-header,
.catalog-header,
.page-heading,
.product-hero {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
}
.block-header h2,
.catalog-header h2,
.page-heading h1,
.note-box h3,
.chart-card h2 {
  margin: 0;
}
.catalog-more,
.text-link {
  font-weight: 700;
}
.table-card {
  overflow: auto;
  border-radius: 4px;
}
.catalog-table {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
}
.catalog-table th,
.catalog-table td {
  border-bottom: 1px solid #e5e5e5;
  padding: 12px 10px;
  text-align: left;
  vertical-align: top;
  font-size: 14px;
}
.catalog-table th {
  background: #f6f8fb;
  color: #555;
  font-size: 12px;
}
.catalog-table tr.is-best {
  background: var(--green-soft);
}
.compact th,
.compact td {
  padding: 10px 9px;
}
.product-link,
.shop-link {
  font-weight: 700;
}
.row-sub {
  margin-top: 4px;
  font-size: 12px;
}
.price-col strong {
  color: var(--accent-deep);
  font-size: 18px;
}
.rank-cell {
  width: 44px;
  color: var(--accent-deep);
  font-weight: 700;
}
.tiny-badge {
  border: 1px solid #f3cf8a;
  background: var(--accent-soft);
  border-radius: 99px;
  padding: 3px 8px;
  font-size: 11px;
  color: #8a5200;
}
.breadcrumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
  color: var(--muted);
  font-size: 12px;
}
.page-heading {
  padding: 4px 0 8px;
}
.filter-row {
  margin: 12px 0 6px;
}
.filter-chip {
  border: 1px solid var(--line);
  background: #fff;
  color: var(--muted);
}
.filter-chip.is-active {
  border-color: var(--link);
  background: #eef5ff;
  color: var(--link-strong);
}
.category-heading {
  align-items: flex-start;
}
.category-meta,
.spec-row,
.tab-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.meta-card {
  min-width: 160px;
  padding: 14px 16px;
}
.meta-card span {
  display: block;
  color: var(--muted);
  font-size: 12px;
}
.meta-card strong {
  display: block;
  font-size: 26px;
  margin-top: 6px;
}
.product-hero {
  align-items: stretch;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  padding: 18px;
}
.product-overview {
  flex: 1;
}
.price-focus {
  width: min(320px, 100%);
  background: #fff9ef;
  border: 1px solid #f0d19b;
  border-radius: 4px;
  padding: 16px;
}
.price-label,
.price-update {
  font-size: 12px;
}
.price-amount {
  font-size: 34px;
  font-weight: 700;
  margin: 8px 0;
}
.spec-row span {
  border: 1px solid #d8e2f0;
  background: #f6faff;
  padding: 6px 10px;
  border-radius: 99px;
  font-size: 12px;
}
.tab-row {
  margin: 16px 0 0;
  border-bottom: 2px solid #ced8e5;
}
.tab-link {
  display: inline-flex;
  align-items: center;
  padding: 12px 16px;
  color: var(--muted);
  border: 1px solid transparent;
  border-bottom: 0;
}
.tab-link.is-active {
  color: var(--link-strong);
  background: #fff;
  border-color: #ced8e5;
  border-top: 3px solid var(--accent);
}
.note-box h3 {
  margin-bottom: 10px;
}
.note-box ul {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
  line-height: 1.8;
}
.chart {
  display: flex;
  align-items: end;
  gap: 10px;
  min-height: 250px;
}
.bar {
  flex: 1;
  display: grid;
  gap: 8px;
  align-items: end;
}
.bar-value,
.bar-label {
  text-align: center;
  font-size: 12px;
}
.bar-shape {
  border-radius: 4px 4px 0 0;
  background: linear-gradient(180deg, #feb54c 0%, #f08e00 100%);
  border: 1px solid #db8c1b;
  min-height: 24px;
}
.site-footer {
  margin-top: 34px;
  border-top: 1px solid var(--line);
  background: #fff;
  font-size: 12px;
  color: var(--muted);
}
.empty-box {
  text-align: center;
  margin-top: 18px;
}

@media (max-width: 980px) {
  .masthead,
  .utility-inner,
  .top-links-inner,
  .site-footer-inner,
  .block-header,
  .catalog-header,
  .page-heading,
  .product-hero {
    flex-direction: column;
    align-items: flex-start;
  }
  .masthead-search,
  .hero-search,
  .hero-grid,
  .product-grid,
  .summary-grid,
  .admin-kpis {
    grid-template-columns: 1fr;
    width: 100%;
  }
  .category-meta,
  .spec-row {
    width: 100%;
  }
  .price-focus {
    width: 100%;
  }
}
`;
