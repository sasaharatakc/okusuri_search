import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, CatalogShell, SourceBadge } from "@/app/_components/catalog-ui.jsx";
import { PriceHistoryChart, ProductTabs } from "@/app/_components/product-ui.jsx";
import { getCategoriesIndex, getProductHistoryPageData } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const pageData = await getProductHistoryPageData(resolvedParams.slug);

  if (!pageData) {
    return {
      title: "価格推移が見つかりません"
    };
  }

  return {
    title: `${pageData.product.name} | 価格推移`,
    description: `${pageData.product.name} の価格推移ページです。`
  };
}

export default async function ProductHistoryPage({ params }) {
  const resolvedParams = await params;
  const pageData = await getProductHistoryPageData(resolvedParams.slug);

  if (!pageData) {
    notFound();
  }

  const { categories } = await getCategoriesIndex();

  return (
    <CatalogShell
      categories={categories}
      currentCategorySlug={pageData.product.categorySlug}
      searchQuery={pageData.product.genericName}
    >
      <Breadcrumbs
        items={[
          { label: "トップ", href: "/" },
          { label: pageData.product.categoryLabel, href: `/categories/${pageData.product.categorySlug}` },
          { label: pageData.product.name, href: `/products/${pageData.product.slug}` },
          { label: "価格推移" }
        ]}
      />

      <section className="page-heading">
        <div>
          <div className="section-eyebrow">価格推移</div>
          <h1>{pageData.product.name} の価格推移</h1>
          <p>価格の時系列だけを独立して確認できる画面です。</p>
        </div>
        <div className="quick-links">
          <SourceBadge dataSource={pageData.dataSource} />
          <Link className="text-link" href={`/products/${pageData.product.slug}`}>価格比較へ戻る</Link>
        </div>
      </section>

      <ProductTabs active="history" product={pageData.product} />

      <section className="chart-card">
        <PriceHistoryChart history={pageData.priceHistory} />
      </section>
    </CatalogShell>
  );
}
