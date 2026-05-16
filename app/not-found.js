import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <div className="shell page">
        <div className="empty-box">
          <h1>ページが見つかりません</h1>
          <p>トップまたはカテゴリ一覧から移動してください。</p>
          <p>
            <Link href="/">トップへ戻る</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
