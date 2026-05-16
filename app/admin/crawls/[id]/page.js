import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AdminPageHeader,
  CrawlJobItemsTable,
  StatusText
} from "@/app/_components/admin-ui.jsx";
import { getAdminCrawlJobDetailData } from "@/src/admin/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AdminCrawlJobDetailPage({ params }) {
  const resolvedParams = await params;
  const pageData = await getAdminCrawlJobDetailData(resolvedParams.id);

  if (!pageData) {
    notFound();
  }

  const { job, items, dataSource } = pageData;

  return (
    <>
      <AdminPageHeader
        eyebrow="クロールジョブ詳細"
        title={job.id}
        description={`${job.vendorName || "Unassigned"} / ${job.runType} / ${job.engineSummary}`}
        dataSource={dataSource}
        action={<Link className="catalog-more" href="/admin/crawls">一覧へ戻る</Link>}
      />

      <section className="admin-kpis">
        <div className="meta-card"><span>状態</span><strong><StatusText status={job.status} /></strong></div>
        <div className="meta-card"><span>対象件数</span><strong>{job.requestedCount}</strong></div>
        <div className="meta-card"><span>成功</span><strong>{job.successCount}</strong></div>
        <div className="meta-card"><span>失敗</span><strong>{job.failureCount}</strong></div>
      </section>

      <section className="catalog-section">
        <div className="catalog-header">
          <div>
            <div className="section-eyebrow">ジョブ内訳</div>
            <h2>取得アイテム</h2>
            <p>商品 URL ごとの成否とエラーメッセージを確認できます。</p>
          </div>
        </div>
        <CrawlJobItemsTable items={items} />
      </section>
    </>
  );
}
