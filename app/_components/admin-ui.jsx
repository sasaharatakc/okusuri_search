import Link from "next/link";
import { formatCurrency, formatObservedAt, SourceBadge } from "@/app/_components/catalog-ui.jsx";
import { AdminSidebarNav } from "@/app/_components/admin-sidebar-nav.jsx";

export function formatPercent(value) {
  if (value === null || value === undefined) {
    return "未計算";
  }

  return `${Number(value).toFixed(2)}%`;
}

export function StatusText({ status }) {
  const labels = {
    completed: "完了",
    partial: "一部失敗",
    failed: "失敗",
    running: "実行中",
    queued: "待機中"
  };

  return labels[status] || status;
}

export function AdminPageHeader({ eyebrow, title, description, dataSource, action = null }) {
  return (
    <section className="page-heading">
      <div>
        <div className="section-eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="search-page-tools">
        {action}
        {dataSource ? <SourceBadge dataSource={dataSource} /> : null}
      </div>
    </section>
  );
}

export function AdminWorkspace({ children }) {
  return (
    <section className="admin-shell">
      <AdminSidebarNav />
      <div className="admin-content">
        {children}
      </div>
    </section>
  );
}

export function AdminKpiGrid({ summary }) {
  return (
    <section className="admin-kpis">
      <div className="meta-card"><span>公開商品</span><strong>{summary.products}</strong></div>
      <div className="meta-card"><span>有効業者</span><strong>{summary.vendors}</strong></div>
      <div className="meta-card"><span>完了ジョブ</span><strong>{summary.completedJobs}</strong></div>
      <div className="meta-card"><span>保留マッチ</span><strong>{summary.pendingMatches}</strong></div>
    </section>
  );
}

export function AdminRequirementSections({ sections }) {
  return (
    <section className="admin-requirement-grid">
      {sections.map((section) => (
        <div className="note-box" key={section.title}>
          <h3>{section.title}</h3>
          <ul>
            {section.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export function AdminSimpleListTable({ columns, rows }) {
  return (
    <div className="table-card">
      <table className="catalog-table compact">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || `${index}-${row[columns[0].key]}`}>
              {columns.map((column) => (
                <td key={column.key}>{row[column.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CrawlJobsTable({ jobs, detailHrefPrefix = "/admin/crawls" }) {
  return (
    <div className="table-card">
      <table className="catalog-table compact">
        <thead>
          <tr>
            <th>ID</th>
            <th>業者</th>
            <th>状態</th>
            <th>対象件数</th>
            <th>成功</th>
            <th>失敗</th>
            <th>エンジン</th>
            <th>開始</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id}>
              <td>
                <Link className="product-link" href={`${detailHrefPrefix}/${job.id}`}>{job.id}</Link>
              </td>
              <td>{job.vendorName}</td>
              <td><StatusText status={job.status} /></td>
              <td>{job.requestedCount}</td>
              <td>{job.successCount}</td>
              <td>{job.failureCount}</td>
              <td>{job.engineSummary}</td>
              <td>{formatObservedAt(job.startedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PriceEventsTable({ events }) {
  return (
    <div className="table-card">
      <table className="catalog-table compact">
        <thead>
          <tr>
            <th>時刻</th>
            <th>商品</th>
            <th>業者</th>
            <th>イベント</th>
            <th>前回</th>
            <th>現在</th>
            <th>変動</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id}>
              <td>{formatObservedAt(event.changedAt)}</td>
              <td>
                <Link className="product-link" href={`/products/${event.productSlug}`}>{event.productName}</Link>
              </td>
              <td>{event.vendorName}</td>
              <td>{event.changeType}</td>
              <td>{formatCurrency(event.previousTotalPrice)}</td>
              <td>{formatCurrency(event.currentTotalPrice)}</td>
              <td>{event.changeType === "stock_changed" ? "在庫変化" : formatPercent(event.diffPercent)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CrawlJobItemsTable({ items }) {
  return (
    <div className="table-card">
      <table className="catalog-table compact">
        <thead>
          <tr>
            <th>状態</th>
            <th>商品</th>
            <th>URL</th>
            <th>HTTP</th>
            <th>エラー</th>
            <th>完了時刻</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td><StatusText status={item.status} /></td>
              <td>
                {item.productSlug ? (
                  <Link className="product-link" href={`/products/${item.productSlug}`}>{item.productName || item.sourceProductName || "未紐付け"}</Link>
                ) : (
                  item.productName || item.sourceProductName || "未紐付け"
                )}
              </td>
              <td>
                <a className="text-link" href={item.sourceUrl} rel="noreferrer" target="_blank">{item.sourceUrl}</a>
              </td>
              <td>{item.httpStatus || "-"}</td>
              <td>{item.errorMessage || item.errorCode || "-"}</td>
              <td>{formatObservedAt(item.finishedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
