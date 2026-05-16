import {
  AdminPageHeader,
  AdminRequirementSections,
  AdminSimpleListTable
} from "@/app/_components/admin-ui.jsx";
import { adminPageRequirements } from "@/src/admin/requirements.mjs";
import { getAdminDashboardData } from "@/src/admin/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminMatchingQueuePage() {
  const dashboard = await getAdminDashboardData();

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.matchingQueue.eyebrow}
        title={adminPageRequirements.matchingQueue.title}
        description={adminPageRequirements.matchingQueue.description}
        dataSource={dashboard.dataSource}
      />
      <AdminRequirementSections sections={adminPageRequirements.matchingQueue.sections} />
      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">保留中の候補</div>
            <h2>matching queue</h2>
            <p>商品追加の自動提案と誤マッチ防止のための確認リストです。</p>
          </div>
        </div>
        <AdminSimpleListTable
          columns={[
            { key: "sourceName", label: "source_product_name" },
            { key: "suggestedProduct", label: "候補商品" },
            { key: "vendorName", label: "業者" },
            { key: "confidence", label: "信頼度" }
          ]}
          rows={dashboard.matchingQueue.map((item) => ({
            id: item.id,
            sourceName: item.sourceName,
            suggestedProduct: item.suggestedProduct || "未提案",
            vendorName: item.vendorName,
            confidence: `${item.confidence}%`
          }))}
        />
      </section>
    </>
  );
}
