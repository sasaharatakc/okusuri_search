import { notFound } from "next/navigation";
import { Breadcrumbs, CatalogShell, SourceBadge } from "@/app/_components/catalog-ui.jsx";
import { ComparisonQuickLinks, OfferComparisonTable, PriceHistoryChart, ProductHero, ProductNotes, ProductTabs, RelatedProductsTable, StrengthVariantLinks } from "@/app/_components/product-ui.jsx";
import { getCategoriesIndex, getProductPageData } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const pageData = await getProductPageData(resolvedParams.slug);

  if (!pageData) {
    return {
      title: "商品が見つかりません"
    };
  }

  return {
    title: `${pageData.product.name} | 商品比較`,
    description: pageData.product.summaryText || `${pageData.product.name} の価格比較ページです。`
  };
}

export default async function ProductPage({ params }) {
  const resolvedParams = await params;
  const pageData = await getProductPageData(resolvedParams.slug);

  if (!pageData) {
    notFound();
  }

  const { categories } = await getCategoriesIndex();
  const strengthVariants = pageData.relatedProducts.filter(
    (product) => (
      product.variantGroupKey
      && product.variantGroupKey === pageData.product.variantGroupKey
    )
  );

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
          { label: pageData.product.name }
        ]}
      />

      <section className="page-heading">
        <div>
          <div className="section-eyebrow">商品詳細</div>
          <h1>{pageData.product.name}</h1>
        </div>
        <SourceBadge dataSource={pageData.dataSource} />
      </section>

      <ProductHero product={pageData.product} />
      <ProductTabs active="detail" product={pageData.product} />
      <StrengthVariantLinks currentProduct={pageData.product} products={strengthVariants} />
      <ComparisonQuickLinks offers={pageData.product.offers} />

      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">価格比較表</div>
            <h2>{pageData.product.name} の価格比較</h2>
            <p>
              {pageData.product.strengthText?.includes("混在")
                ? "規格・掲載商品名・販売元リンクの確認を優先しています。"
                : "送料込み総額と更新時刻を優先して比較しています。"}
            </p>
          </div>
        </div>
        <OfferComparisonTable offers={pageData.product.offers} />
      </section>

      <section className="product-grid">
        <div className="chart-card">
          <div className="catalog-header">
            <div>
              <div className="section-eyebrow">価格推移</div>
              <h2>直近の総額推移</h2>
            </div>
          </div>
          <PriceHistoryChart history={pageData.product.priceHistory} />
        </div>
        <ProductNotes product={pageData.product} />
      </section>

      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">関連商品</div>
            <h2>{pageData.product.categoryLabel} の近い比較商品</h2>
          </div>
        </div>
        <RelatedProductsTable products={pageData.relatedProducts} />
      </section>
    </CatalogShell>
  );
}
