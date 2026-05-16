import {
  AdminPageHeader,
  AdminRequirementSections,
  AdminSimpleListTable
} from "@/app/_components/admin-ui.jsx";
import { adminPageRequirements } from "@/src/admin/requirements.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminNotificationsPage() {
  const rows = [
    {
      id: "slack-default",
      channel: "Slack",
      trigger: "price_down / stock_changed",
      destination: "運営アラート",
      status: "有効"
    },
    {
      id: "email-admin",
      channel: "Email",
      trigger: "crawl_failed / notification_failed",
      destination: "管理者メール",
      status: "有効"
    }
  ];

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.notifications.eyebrow}
        title={adminPageRequirements.notifications.title}
        description={adminPageRequirements.notifications.description}
      />
      <AdminRequirementSections sections={adminPageRequirements.notifications.sections} />
      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">想定チャネル</div>
            <h2>通知設定のたたき台</h2>
            <p>管理者通知と将来の会員通知を同じモデルで扱う前提です。</p>
          </div>
        </div>
        <AdminSimpleListTable
          columns={[
            { key: "channel", label: "チャネル" },
            { key: "trigger", label: "発火条件" },
            { key: "destination", label: "宛先" },
            { key: "status", label: "状態" }
          ]}
          rows={rows}
        />
      </section>
    </>
  );
}
