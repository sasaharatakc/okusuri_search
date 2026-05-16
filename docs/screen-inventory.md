# 画面一覧

## 公開画面

| ID | 画面名 | 想定ルート | 主目的 | 主コンポーネント | 主な API |
|---|---|---|---|---|---|
| PUB-01 | トップ/検索 | `/` | 商品検索とカテゴリ導線 | 検索バー、注目カテゴリ、人気比較 | `GET /api/search/suggest` |
| PUB-02 | 検索結果 | `/search` | 商品候補一覧表示 | 絞り込み、並び替え、結果カード | `GET /api/products` |
| PUB-03 | カテゴリ一覧 | `/categories/[slug]` | カテゴリ別比較導線 | パンくず、一覧、ランキング | `GET /api/categories/:slug/products` |
| PUB-04 | 商品詳細/価格比較 | `/products/[slug]` | 最安総額比較 | 要約カード、比較表、価格推移、注意事項 | `GET /api/products/:id` |
| PUB-05 | 価格推移詳細 | `/products/[slug]/history` | 時系列変化確認 | 折れ線グラフ、差分イベント一覧 | `GET /api/products/:id/price-history` |
| PUB-06 | 通知登録 | `/alerts/new` | 値下げ通知登録 | 条件設定フォーム、通知チャネル | `POST /api/alerts` |
| PUB-07 | お気に入り | `/watchlist` | ウォッチ商品確認 | 商品カード、通知状態 | `GET /api/me/watchlist` |
| PUB-08 | 比較ルール説明 | `/about/comparison-policy` | 比較条件の透明化 | 比較条件、更新ルール、免責 | CMS or static |
| PUB-09 | 法務/免責 | `/legal/*` | 免責と表示義務 | 利用規約、免責、特商法方針 | static |

## 認証画面

| ID | 画面名 | 想定ルート | 主目的 | 主コンポーネント | 主な API |
|---|---|---|---|---|---|
| AUTH-01 | ログイン | `/login` | 管理者/会員ログイン | メール、パスワード、SSO | `POST /api/auth/login` |
| AUTH-02 | 通知設定 | `/settings/alerts` | 通知ルール管理 | しきい値、配信先、配信停止 | `GET/PUT /api/me/alert-rules` |

## 管理画面

| ID | 画面名 | 想定ルート | 主目的 | 主コンポーネント | 主な API |
|---|---|---|---|---|---|
| ADM-01 | 管理ダッシュボード | `/admin` | 全体状況監視 | KPI、直近エラー、更新件数 | `GET /api/admin/dashboard` |
| ADM-02 | クロールジョブ一覧 | `/admin/crawls` | 取得ジョブ監視 | 一覧、状態フィルタ、再実行 | `GET /api/admin/crawl-jobs` |
| ADM-03 | クロールジョブ詳細 | `/admin/crawls/[id]` | ジョブ内訳確認 | 実行ログ、対象商品、失敗理由 | `GET /api/admin/crawl-jobs/:id` |
| ADM-04 | 価格差分一覧 | `/admin/price-events` | 価格更新確認 | 差分表、前回比、通知状態 | `GET /api/admin/price-events` |
| ADM-05 | 商品マスタ一覧 | `/admin/products` | 商品管理 | 一覧、編集、公開状態 | `GET /api/admin/products` |
| ADM-06 | 商品詳細編集 | `/admin/products/[id]` | 商品属性修正 | 基本情報、関連商品、注意事項 | `GET/PUT /api/admin/products/:id` |
| ADM-07 | 業者一覧 | `/admin/vendors` | 業者設定管理 | 一覧、利用状態、最終取得 | `GET /api/admin/vendors` |
| ADM-08 | 業者詳細/抽出設定 | `/admin/vendors/[id]` | Firecrawl 設定管理 | プロンプト、タイムアウト、URL ルール | `GET/PUT /api/admin/vendors/:id` |
| ADM-09 | 商品追加フロー | `/admin/onboarding` | 新商品投入管理 | ドラフト、取得方式、承認ステップ | `POST /api/admin/onboarding` |
| ADM-10 | 商品マッチング保留 | `/admin/matching-queue` | 自動紐付け承認 | 候補比較、承認、差し戻し | `GET /api/admin/matching-queue` |
| ADM-11 | 通知ルール管理 | `/admin/notifications` | 配信設定管理 | チャネル、テンプレート、失敗再送 | `GET /api/admin/notifications` |
| ADM-12 | 監査ログ | `/admin/audit-logs` | 操作追跡 | 操作者、対象、変更差分 | `GET /api/admin/audit-logs` |
| ADM-13 | 法務レビュー待ち | `/admin/compliance-queue` | 表現審査 | 表示対象、却下理由、承認操作 | `GET /api/admin/compliance-queue` |
| ADM-14 | 運用設定 | `/admin/settings` | 日次ジョブ/比較ルール管理 | 実行時刻、閾値、文言テンプレ | `GET/PUT /api/admin/settings` |

## 商品詳細ページの UI セクション

1. ヘッダー: 商品名、成分名、規格、注意喚起
2. 要約カード: 最安総額、最安条件、更新日時、在庫状態
3. 比較テーブル: 本体価格、送料、総額、配送、発送国、在庫
4. 価格推移: 7 日、30 日、90 日
5. 比較条件説明: 送料条件、為替条件、取得ルール
6. 法務注意: 個人輸入に関する注意、免責

## 優先順位

### MVP 必須

- PUB-01
- PUB-02
- PUB-04
- AUTH-01
- ADM-01
- ADM-02
- ADM-04
- ADM-05
- ADM-07
- ADM-09

### Phase 2

- PUB-05
- PUB-06
- PUB-07
- AUTH-02
- ADM-10
- ADM-11
- ADM-12
