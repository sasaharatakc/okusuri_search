# アーキテクチャ

## 1. 全体像

```mermaid
flowchart LR
  U["Users"] --> FE["Next.js Frontend"]
  FE --> API["Application API"]
  API --> DB["PostgreSQL"]
  API --> SEARCH["Search Index"]
  SCHED["Scheduler / Cron"] --> JOB["Price Crawl Job"]
  JOB --> ACQ["Acquisition Engine"]
  ACQ --> FC["Firecrawl v2 API"]
  ACQ --> PW["Playwright / Headless Chrome"]
  JOB --> DB
  JOB --> NOTIFY["Email / Slack / LINE"]
  ADM["Admin Console"] --> API
```

## 2. コンポーネント

### フロントエンド

- Next.js
- 商品詳細、検索、比較一覧、通知画面

### API

- 商品検索
- 比較表示用の集約 API
- 管理画面 API

### 取得基盤

- スケジューラが日次で起動
- ベンダーごとに `Firecrawl` または `Playwright` を選択
- API 非依存サイトは `Playwright` で JS 描画後の DOM を抽出
- 必要に応じて Firecrawl `map` で業者 URL 発見
- テンプレート変化が大きい業者は Firecrawl `crawl` または手動の selector 更新で再調査

### データ層

- PostgreSQL にマスタ、履歴、通知、監査を保存
- 検索専用インデックスは検索性能向上のために別管理

## 3. 価格取得フロー

1. 有効な `vendor_listings` を読み込む
2. 取得エンジンを選択し、JSON 抽出または selector ベースの DOM 抽出を実行する
3. 抽出結果を正規化して `price_observations` に保存する
4. 前回観測値との差分を計算して `price_change_events` を作成する
5. しきい値条件に合う場合のみ通知を送る
6. 抽出失敗は他商品の処理を止めず、Slack に通知する

## 4. Firecrawl の使い分け

### `map`

- カテゴリ URL や商品一覧 URL を探索する
- 新規業者登録時や週次棚卸しで使う

### `scrape`

- 商品ページの価格、送料、在庫、配送情報を抽出する
- 日次定期取得の主力

### `crawl`

- 業者サイトの構造変化検知やテンプレート再解析に使う
- 毎日全件には使わず、週次または変更時のみ実行する

## 4.1 Playwright の使い分け

- JavaScript 描画後に価格が出る商品ページに使う
- `selectorConfig` で `h1`、発送文言、数量別価格セクションなどを明示的に指定する
- `packageOfferText` / `packageOfferRows` から `1錠あたり` 単価を計算して保存する
- `scrapeOptions.delayMs`、User-Agent、ヘッダ設定で過度なアクセスを避ける

## 5. 障害対策

- 業者単位でジョブを分離する
- HTML 変化があっても他業者の処理を止めない
- `402` `429` `5xx` を分類して再試行可否を分ける
- 取得失敗率が閾値を超えたらアラートを上げる
- selector 抽出に失敗したら Slack Webhook に通知する

## 6. セキュリティ

- API キーは環境変数管理
- 管理画面は RBAC
- 監査ログで価格修正と設定変更を追跡

## 7. 公開前チェック

- 法務レビュー
- robots と利用規約確認
- 比較表示根拠の検証
- Firecrawl / Playwright 抽出精度の検証
