import Link from "next/link";
import {
  AdminKpiGrid,
  AdminPageHeader,
  CrawlJobsTable,
  PriceEventsTable
} from "@/app/_components/admin-ui.jsx";
import { getAdminDashboardData } from "@/src/admin/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminDashboardPage() {
  const dashboard = await getAdminDashboardData();

  return (
    <>
      <AdminPageHeader
        eyebrow="管理ダッシュボード"
        title="運営ダッシュボード"
        description="取得状況、直近ジョブ、価格差分、マッチング保留をまとめて確認できます。"
        dataSource={dashboard.dataSource}
        action={<Link className="catalog-more" href="/admin/crawls">クロール一覧へ</Link>}
      />

      <AdminKpiGrid summary={dashboard.summary} />

      <section className="product-grid">
        <div className="note-box">
          <h3>直近のクロールジョブ</h3>
          <ul>
            {dashboard.recentCrawlJobs.map((job) => (
              <li key={job.id}>
                <Link className="text-link" href={`/admin/crawls/${job.id}`}>{job.id}</Link>
                {" / "}
                {job.vendorName || job.vendor?.name || "Unassigned"}
                {" / "}
                {job.successCount}-{job.requestedCount}
                {" / "}
                {job.status}
              </li>
            ))}
          </ul>
        </div>
        <div className="note-box">
          <h3>マッチング保留</h3>
          <ul>
            {dashboard.matchingQueue.map((item) => (
              <li key={item.id}>
                {item.sourceName}
                {" → "}
                {item.suggestedProduct || "未提案"}
                {" / 信頼度 "}
                {item.confidence}%
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">クロールジョブ</div>
            <h2>直近ジョブ</h2>
            <p>Playwright / Firecrawl を含む取得ジョブの最新状況です。</p>
          </div>
          <Link className="catalog-more" href="/admin/crawls">一覧へ</Link>
        </div>
        <CrawlJobsTable jobs={dashboard.recentCrawlJobs} />
      </section>

      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">価格差分</div>
            <h2>直近の価格更新</h2>
            <p>通知対象の差分を中心に新しい順で表示しています。</p>
          </div>
          <Link className="catalog-more" href="/admin/price-events">一覧へ</Link>
        </div>
        <PriceEventsTable events={dashboard.recentPriceEvents} />
      </section>
    </>
  );
}
