import { notFound } from "next/navigation";
import { Breadcrumbs, CatalogShell, CategoryTable, SourceBadge, formatCurrency } from "@/app/_components/catalog-ui.jsx";
import { getCategoryPageData, getCategoriesIndex } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const pageData = await getCategoryPageData(resolvedParams.slug);

  if (!pageData) {
    return {
      title: "カテゴリが見つかりません"
    };
  }

  return {
    title: `${pageData.category.label} | Price Monitor`,
    description: pageData.category.description
  };
}

export default async function CategoryPage({ params }) {
  const resolvedParams = await params;
  const pageData = await getCategoryPageData(resolvedParams.slug);

  if (!pageData) {
    notFound();
  }

  const { categories } = await getCategoriesIndex();

  return (
    <CatalogShell categories={categories} currentCategorySlug={pageData.category.slug}>
      <Breadcrumbs
        items={[
          { label: "トップ", href: "/" },
          { label: "カテゴリ一覧" },
          { label: pageData.category.label }
        ]}
      />

      <section className="page-heading">
        <div>
          <div className="section-eyebrow">{pageData.category.shortLabel}</div>
          <h1>{pageData.category.label}</h1>
          <p>{pageData.category.description}</p>
        </div>
        <SourceBadge dataSource={pageData.dataSource} />
      </section>

      <section className="category-heading">
        <div className="meta-card">
          <span>掲載商品数</span>
          <strong>{pageData.category.productCount}</strong>
        </div>
        <div className="meta-card">
          <span>参考最安価格</span>
          <strong>{formatCurrency(pageData.category.lowestPrice)}</strong>
        </div>
      </section>

      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">Category Catalog</div>
            <h2>{pageData.category.label} の価格比較一覧</h2>
            <p>カテゴリ単位で、商品と参考最安価格を DB から取得して表示しています。</p>
          </div>
        </div>
        <CategoryTable products={pageData.products} />
      </section>
    </CatalogShell>
  );
}
