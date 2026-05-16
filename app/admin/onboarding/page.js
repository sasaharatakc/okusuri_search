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

export default async function AdminOnboardingPage() {
  const config = await loadVendorConfig(path.resolve("config/vendors.json"));
  const rows = (config.vendors || []).flatMap((vendor) =>
    (vendor.products || []).map((product) => ({
      id: `${vendor.id}-${product.productId}`,
      vendor: vendor.displayName,
      product: product.productName,
      slug: product.productSlug,
      packageSize: product.packageSize,
      acquisition: product.localHtmlPath ? "local-html" : vendor.engine,
      source: product.url
    }))
  );

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.onboarding.eyebrow}
        title={adminPageRequirements.onboarding.title}
        description={adminPageRequirements.onboarding.description}
      />
      <AdminRequirementSections sections={adminPageRequirements.onboarding.sections} />
      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">現在の投入対象</div>
            <h2>日次取得に乗る商品</h2>
            <p>登録済み productSlug は、設定後の次回日次ジョブから自動で取得対象に入ります。</p>
          </div>
        </div>
        <AdminSimpleListTable
          columns={[
            { key: "vendor", label: "業者" },
            { key: "product", label: "商品名" },
            { key: "slug", label: "productSlug" },
            { key: "packageSize", label: "比較内容量" },
            { key: "acquisition", label: "取得方式" }
          ]}
          rows={rows}
        />
      </section>
    </>
  );
}
