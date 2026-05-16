import path from "node:path";
import {
  AdminPageHeader,
  AdminRequirementSections,
  AdminSimpleListTable
} from "@/app/_components/admin-ui.jsx";
import { adminPageRequirements } from "@/src/admin/requirements.mjs";
import { loadVendorConfig } from "@/src/pricing/job.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminVendorsPage() {
  const config = await loadVendorConfig(path.resolve("config/vendors.json"));
  const rows = (config.vendors || []).map((vendor) => ({
    id: vendor.id,
    name: vendor.displayName,
    engine: vendor.engine,
    products: String((vendor.products || []).length),
    shipping: vendor.shippingRules?.mode || "product-level",
    note: vendor.baseUrl || vendor.homepageUrl || "-"
  }));

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.vendors.eyebrow}
        title={adminPageRequirements.vendors.title}
        description={adminPageRequirements.vendors.description}
      />
      <AdminRequirementSections sections={adminPageRequirements.vendors.sections} />
      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">設定済み業者</div>
            <h2>vendor config 一覧</h2>
            <p>エンジン、対象商品数、送料ルールの入口をここで確認できます。</p>
          </div>
        </div>
        <AdminSimpleListTable
          columns={[
            { key: "name", label: "業者" },
            { key: "engine", label: "取得方式" },
            { key: "products", label: "商品数" },
            { key: "shipping", label: "送料ルール" },
            { key: "note", label: "ベースURL" }
          ]}
          rows={rows}
        />
      </section>
    </>
  );
}
