import { AdminPageHeader, CrawlJobsTable } from "@/app/_components/admin-ui.jsx";
import { getAdminCrawlJobsData } from "@/src/admin/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminCrawlJobsPage() {
  const pageData = await getAdminCrawlJobsData();

  return (
    <>
      <AdminPageHeader
        eyebrow="クロールジョブ一覧"
        title="クロールジョブ一覧"
        description="取得ジョブを新しい順に確認できます。失敗したアイテムは詳細ページで確認できます。"
        dataSource={pageData.dataSource}
      />
      <CrawlJobsTable jobs={pageData.jobs} />
    </>
  );
}
