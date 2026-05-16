import { CatalogShell, CategoryTable, Breadcrumbs, SearchForm, SourceBadge } from "@/app/_components/catalog-ui.jsx";
import { getSearchPageData } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams.q || "";

  return {
    title: query ? `${query} | 検索結果` : "全商品検索",
    description: "商品名、成分名、カテゴリ名から比較商品を探せる検索ページです。"
  };
}

export default async function SearchPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams.q || "";
  const categorySlug = resolvedSearchParams.category || "";
  const pageData = await getSearchPageData(query, categorySlug);

  return (
    <CatalogShell categories={pageData.categories} currentCategorySlug={categorySlug} searchQuery={query}>
      <Breadcrumbs
        items={[
          { label: "トップ", href: "/" },
          { label: "検索結果" }
        ]}
      />

      <section className="page-heading">
        <div>
          <div className="section-eyebrow">検索結果</div>
          <h1>{query || (pageData.activeCategory ? pageData.activeCategory.label : "全商品一覧")}</h1>
          <p>{pageData.total} 件の候補をカテゴリ単位で表示しています。</p>
        </div>
        <div className="search-page-tools">
          <SearchForm compact defaultQuery={query} />
          <SourceBadge dataSource={pageData.dataSource} />
        </div>
      </section>

      <div className="filter-row">
        <a className={`filter-chip ${categorySlug ? "" : "is-active"}`} href={`/search?q=${encodeURIComponent(query)}`}>全カテゴリ</a>
        {pageData.categories.map((category) => (
          <a
            className={`filter-chip ${categorySlug === category.slug ? "is-active" : ""}`}
            href={`/search?q=${encodeURIComponent(query)}&category=${category.slug}`}
            key={category.slug}
          >
            {category.label}
          </a>
        ))}
      </div>

      {pageData.groups.length ? pageData.groups.map((group) => (
        <section className="catalog-section" key={group.category.slug}>
          <div className="catalog-header">
            <div>
              <div className="section-eyebrow">{group.category.shortLabel}</div>
              <h2>{group.category.label}</h2>
              <p>{group.category.description}</p>
            </div>
          </div>
          <CategoryTable products={group.products} />
        </section>
      )) : (
        <div className="empty-box">
          該当する比較商品が見つかりませんでした。別の成分名やカテゴリ名で試してください。
        </div>
      )}
    </CatalogShell>
  );
}
