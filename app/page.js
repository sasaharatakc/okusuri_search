import { CatalogShell, CategorySummaryGrid, CategoryTable, SourceBadge } from "@/app/_components/catalog-ui.jsx";
import { getCatalogHomeData } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function HomePage() {
  const { categories, sections, dataSource } = await getCatalogHomeData();

  return (
    <CatalogShell categories={categories}>
      <section className="hero-grid">
        <div className="hero-main">
          <div className="section-eyebrow">Next.js 本体画面</div>
          <h1>商品検索から詳細比較まで、DB でつながる Phase 2。</h1>
          <p>
            カテゴリ一覧に加えて、商品詳細、価格推移、全文検索、商品画像表示まで Next.js App Router 側へ載せています。
            PostgreSQL 接続時は DB、未接続時は fallback data で同じ画面が動きます。
          </p>
          <div className="quick-links">
            <SourceBadge dataSource={dataSource} />
          </div>
        </div>
        <div className="hero-side">
          <div className="section-eyebrow">カテゴリ早見表</div>
          <CategorySummaryGrid categories={categories} />
        </div>
      </section>

      {sections.map((section) => (
        <section className="catalog-section" key={section.category.slug}>
          <div className="catalog-header">
            <div>
              <div className="section-eyebrow">{section.category.shortLabel}</div>
              <h2>{section.category.label}</h2>
              <p>{section.category.description}</p>
            </div>
          </div>
          <CategoryTable products={section.products} />
        </section>
      ))}
    </CatalogShell>
  );
}
