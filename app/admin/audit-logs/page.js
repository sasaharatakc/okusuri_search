import {
  AdminPageHeader,
  AdminRequirementSections,
  AdminSimpleListTable
} from "@/app/_components/admin-ui.jsx";
import { adminPageRequirements } from "@/src/admin/requirements.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminAuditLogsPage() {
  const rows = [
    {
      id: "audit-001",
      actor: "operator@example.com",
      action: "vendor config update",
      target: "medicine-shop / PROD-104",
      result: "success"
    },
    {
      id: "audit-002",
      actor: "admin@example.com",
      action: "product publish",
      target: "kamagra-gold-100mg-4-tabs",
      result: "success"
    }
  ];

  return (
    <>
      <AdminPageHeader
        eyebrow={adminPageRequirements.auditLogs.eyebrow}
        title={adminPageRequirements.auditLogs.title}
        description={adminPageRequirements.auditLogs.description}
      />
      <AdminRequirementSections sections={adminPageRequirements.auditLogs.sections} />
      <AdminSimpleListTable
        columns={[
          { key: "actor", label: "操作者" },
          { key: "action", label: "操作" },
          { key: "target", label: "対象" },
          { key: "result", label: "結果" }
        ]}
        rows={rows}
      />
    </>
  );
}
