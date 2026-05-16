import {
  AdminPageHeader,
  AdminRequirementSections,
  AdminSimpleListTable
} from "@/app/_components/admin-ui.jsx";
import { adminPageRequirements } from "@/src/admin/requirements.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminSettingsPage() {
  const rows = [
    {
      id: "set-001",
      key: "daily-price-job",
      value: "毎日 08:00 JST",
      note: "対象vendorの商品を自動取得"
    },
    {
      id: "set-002",
      key: "price-threshold",
      value: "5%",
      note: "price_change_events 通知対象の下限"
    },
    {
      id: "set-003",
      key: "comparison-sort",
      value: "総額昇順",
      note: "単価は送料込み総額ベースで計算"
    }
  ];

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.settings.eyebrow}
        title={adminPageRequirements.settings.title}
        description={adminPageRequirements.settings.description}
      />
      <AdminRequirementSections sections={adminPageRequirements.settings.sections} />
      <AdminSimpleListTable
        columns={[
          { key: "key", label: "設定キー" },
          { key: "value", label: "値" },
          { key: "note", label: "補足" }
        ]}
        rows={rows}
      />
    </>
  );
}
