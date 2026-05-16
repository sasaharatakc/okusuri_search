# DB 設計

## 1. 設計方針

- 商品マスタと業者掲載情報を分離する
- 価格は履歴テーブルに追記し、上書きしない
- 取得ジョブの実行ログと価格イベントを別管理にする
- 管理画面運用に必要な監査情報を保持する

## 2. コアエンティティ

### 2.1 商品系

- `products`
  - 統合商品マスタ
- `product_aliases`
  - 表記ゆれ、一般名、ブランド名
- `product_categories`
  - カテゴリ階層
- `product_category_links`
  - 商品とカテゴリの中間

### 2.2 業者系

- `vendors`
  - 業者基本情報
- `vendor_scrape_configs`
  - Firecrawl prompt または Playwright selector の抽出設定
- `vendor_listings`
  - 業者上の商品掲載単位

### 2.3 観測系

- `crawl_jobs`
  - 1 回の取得ジョブ
- `crawl_job_items`
  - 商品ページごとの処理結果
- `price_observations`
  - 価格観測履歴
- `price_change_events`
  - 前回差分から生成したイベント

### 2.4 通知系

- `users`
- `notification_channels`
- `alert_rules`
- `notifications`

### 2.5 管理系

- `matching_queue`
- `audit_logs`
- `compliance_reviews`

## 3. 主なリレーション

```mermaid
erDiagram
  PRODUCTS ||--o{ PRODUCT_ALIASES : has
  PRODUCTS ||--o{ VENDOR_LISTINGS : mapped_to
  VENDORS ||--o{ VENDOR_LISTINGS : owns
  VENDORS ||--|| VENDOR_SCRAPE_CONFIGS : has
  CRAWL_JOBS ||--o{ CRAWL_JOB_ITEMS : contains
  VENDOR_LISTINGS ||--o{ CRAWL_JOB_ITEMS : scraped_as
  VENDOR_LISTINGS ||--o{ PRICE_OBSERVATIONS : records
  PRICE_OBSERVATIONS ||--o{ PRICE_CHANGE_EVENTS : produces
  USERS ||--o{ ALERT_RULES : creates
  ALERT_RULES ||--o{ NOTIFICATIONS : triggers
```

## 4. キー設計

- 全テーブルで `UUID` 主キーを使う
- 外部公開 URL は `slug` を利用する
- 価格は `NUMERIC(12,2)` を基本とする
- 通貨は `CHAR(3)` の ISO コードを保持する

## 5. インデックス方針

- `vendor_listings(product_id, is_active)`
- `price_observations(vendor_listing_id, observed_at desc)`
- `price_change_events(product_id, changed_at desc)`
- `crawl_job_items(crawl_job_id, status)`
- `notifications(user_id, status, created_at desc)`

## 6. 保存すべき JSON

- `vendor_scrape_configs.extraction_schema`
- `vendor_scrape_configs.default_prompt`
- `vendor_scrape_configs.scrape_options`
- `crawl_job_items.raw_response`
- `price_observations.extracted_payload`
- `audit_logs.diff_json`

## 7. 履歴保持方針

- `price_observations` は削除しない
- `crawl_job_items.raw_response` は 90 日保管を推奨
- `notifications` と `audit_logs` は 1 年以上保管を推奨

## 8. 将来拡張

- 通貨換算レートテーブル追加
- 業者スコアリング追加
- A/B テストイベント追加

## 9. 実装ファイル

- SQL 実装は [schema.sql](../db/schema.sql) に定義
