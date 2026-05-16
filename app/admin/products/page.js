import {
  AdminPageHeader,
  AdminRequirementSections,
  AdminSimpleListTable
} from "@/app/_components/admin-ui.jsx";
import { adminPageRequirements } from "@/src/admin/requirements.mjs";
import { getCatalogHomeData } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminProductsPage() {
  const catalog = await getCatalogHomeData();
  const products = catalog.sections.flatMap((section) => section.products);
  const variantFamilies = new Set(products.map((product) => product.variantGroupKey).filter(Boolean)).size;

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.products.eyebrow}
        title={adminPageRequirements.products.title}
        description={adminPageRequirements.products.description}
      />

      <section className="admin-kpis">
        <div className="meta-card"><span>公開商品</span><strong>{products.length}</strong></div>
        <div className="meta-card"><span>比較グループ</span><strong>{variantFamilies}</strong></div>
        <div className="meta-card"><span>カテゴリ</span><strong>{catalog.categories.length}</strong></div>
        <div className="meta-card"><span>実装モード</span><strong>{catalog.dataSource === "database" ? "DB" : "Fallback"}</strong></div>
      </section>

      <AdminRequirementSections sections={adminPageRequirements.products.sections} />

      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">現在の公開商品</div>
            <h2>商品一覧</h2>
            <p>ブランド別の比較ページと規格別ページがどう分かれているかを確認できます。</p>
          </div>
        </div>
        <AdminSimpleListTable
          columns={[
            { key: "name", label: "商品名" },
            { key: "generic", label: "一般名" },
            { key: "strength", label: "規格" },
            { key: "packageSize", label: "内容量" },
            { key: "variantGroup", label: "比較グループ" }
          ]}
          rows={products.map((product) => ({
            id: product.slug,
            name: product.name,
            generic: product.genericName,
            strength: product.strengthText,
            packageSize: product.packageSizeText,
            variantGroup: product.variantGroupKey || "-"
          }))}
        />
      </section>
    </>
  );
}
