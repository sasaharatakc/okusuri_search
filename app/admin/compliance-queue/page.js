import {
  AdminPageHeader,
  AdminRequirementSections,
  AdminSimpleListTable
} from "@/app/_components/admin-ui.jsx";
import { adminPageRequirements } from "@/src/admin/requirements.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminComplianceQueuePage() {
  const rows = [
    {
      id: "cmp-001",
      type: "comparison",
      target: "カマグラゴールド 100mg 4錠比較",
      reason: "比較文言と注意書きの確認",
      status: "pending"
    },
    {
      id: "cmp-002",
      type: "copy",
      target: "バイアグラ 100mg 4錠比較",
      reason: "効能断定表現の最終確認",
      status: "pending"
    }
  ];

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.complianceQueue.eyebrow}
        title={adminPageRequirements.complianceQueue.title}
        description={adminPageRequirements.complianceQueue.description}
      />
      <AdminRequirementSections sections={adminPageRequirements.complianceQueue.sections} />
      <AdminSimpleListTable
        columns={[
          { key: "type", label: "review_type" },
          { key: "target", label: "対象" },
          { key: "reason", label: "確認理由" },
          { key: "status", label: "状態" }
        ]}
        rows={rows}
      />
    </>
  );
}
