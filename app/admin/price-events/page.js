import { AdminPageHeader, PriceEventsTable } from "@/app/_components/admin-ui.jsx";
import { getAdminPriceEventsData } from "@/src/admin/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminPriceEventsPage() {
  const pageData = await getAdminPriceEventsData();

  return (
    <>
      <AdminPageHeader
        eyebrow="価格差分一覧"
        title="価格差分一覧"
        description="他社価格の更新を新しい順で確認できます。値下げ通知や在庫変化の確認に使う画面です。"
        dataSource={pageData.dataSource}
      />
      <PriceEventsTable events={pageData.events} />
    </>
  );
}
