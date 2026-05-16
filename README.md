# Personal Import Price Monitor

個人輸入薬の価格比較サイト向けに、要件定義・実装設計・価格取得基盤ひな形をまとめたリポジトリです。`Firecrawl` に加えて、`Playwright` で実ブラウザを操作する API 非依存のスクレイピング方式にも対応しています。

## 収録内容

- 実装向け PRD
- 画面一覧
- DB 設計
- PostgreSQL スキーマ
- Firecrawl v2 API を使う取得クライアント
- Playwright + selector config によるブラウザスクレイパー
- 日次価格取得ジョブ
- 価格差分検知
- Firecrawl 動作確認スクリプト
- ローカル確認用プレビューサーバー

## セットアップ

1. `FIRECRAWL_API_KEY` を取得する
2. `.env.example` を参考に環境変数を設定する
3. `config/vendors.example.json` を `config/vendors.json` にコピーして対象業者を設定する
4. `Playwright` を使う場合は `npx playwright install chromium` を実行する

## よく使うコマンド

```bash
npm run dev
npm run build
npm run db:setup
npm run db:three-sites
node --test
node scripts/firecrawl-smoke.mjs https://firecrawl.dev
node scripts/firecrawl-map.mjs https://example.com
node scripts/firecrawl-crawl.mjs https://example.com
node scripts/analyze-local-price-html.mjs ./snapshots/vendor-page.html --base-package-size=20錠
node scripts/run-daily-price-job.mjs
node scripts/process-notifications.mjs
node scripts/preview-server.mjs
npm run preview:public
npx playwright install chromium
```

ターミナルからまとめて実行したい場合:

```bash
./bin/price-monitor help
./bin/price-monitor setup
./bin/price-monitor dev
./bin/price-monitor test
./bin/price-monitor analyze-html snapshots/vendor-page.html 20錠
```

## ドキュメント

- [要件一覧](./docs/personal-import-price-comparison-requirements.md)
- [PRD](./docs/product-requirements-document.md)
- [画面一覧](./docs/screen-inventory.md)
- [DB 設計](./docs/database-design.md)
- [アーキテクチャ](./docs/architecture.md)
- [Firecrawl セットアップ](./docs/firecrawl-setup.md)
- [3サイト実行手順](./docs/three-site-runbook.md)
- [VS Code 手順](./docs/vscode-step-by-step.md)
- [ターミナル手順](./docs/terminal-step-by-step.md)

## ローカル確認 URL

プレビューサーバー起動後に確認できます。

- 公開トップ: `http://127.0.0.1:4310/`
- 検索結果: `http://127.0.0.1:4310/search?q=tada`
- カテゴリ一覧: `http://127.0.0.1:4310/categories/ed`
- 商品比較: `http://127.0.0.1:4310/products/tadalafil-20mg-20-tabs`
- 価格推移: `http://127.0.0.1:4310/products/tadalafil-20mg-20-tabs/history`
- 管理画面: `http://127.0.0.1:4310/admin`
- 価格差分一覧: `http://127.0.0.1:4310/admin/price-events`
- 公開 API: `http://127.0.0.1:4310/api/products`
- カテゴリ API: `http://127.0.0.1:4310/api/categories`
- 管理 API: `http://127.0.0.1:4310/api/admin/dashboard`

## Phase 1 の起動手順

Next.js 本体画面:

1. PostgreSQL を起動
   - `docker compose up -d`
2. スキーマと seed を投入
   - `npm run db:setup`
3. Next.js を起動
   - `npm run dev`
4. 確認
   - `http://127.0.0.1:3000/`
   - `http://127.0.0.1:3000/categories/ed`
   - `http://127.0.0.1:3000/products/tadalafil-20mg-20-tabs`
   - `http://127.0.0.1:3000/products/tadalafil-20mg-20-tabs/history`
   - `http://127.0.0.1:3000/search?q=tada`
   - `http://127.0.0.1:3000/api/categories`
   - `http://127.0.0.1:3000/api/products`
   - `http://127.0.0.1:3000/api/admin/dashboard`

DB が未設定でも fallback data で画面は表示されますが、`DATABASE_URL` を設定すると DB 接続が優先されます。

## Playwright スクレイピング

- `engine: "playwright"` を vendor または product に設定すると、日次ジョブは `Playwright` で対象ページを開いてから DOM を読み取ります。
- `selectorConfig` には CSS セレクタまたは XPath を指定できます。
- `packageOfferText` または `packageOfferRows` を設定すると、数量別価格テーブルから `packageOffers` と `bestPackageOffer` を自動生成します。
- 取得失敗時はジョブを継続しつつ、`SCRAPE_ALERT_SLACK_WEBHOOK_URL` または `SLACK_WEBHOOK_URL` があれば Slack に通知します。
- `scrapeOptions.delayMs` でアクセス間隔を空けられます。

## 商品画像の自動反映

- `node scripts/run-daily-price-job.mjs` は Firecrawl の JSON 抽出に加えて `images` フォーマットも取得します。
- 抽出された `primaryImageUrl` は `DATABASE_URL` がある場合、`products.primary_image_url` に自動反映されます。
- DB 反映を止めたい場合は `PRICE_DB_SYNC=false` を付けて実行します。

## セット価格のローカル解析

- `npm run prices:analyze-html -- ./snapshots/vendor-page.html --base-package-size=20錠` で、保存済み HTML から複数のセット価格を解析できます。
- 出力には `packageOffers` と `bestPackageOffer` が含まれ、`1錠あたり` の単価比較に使えます。
- このワークフローは手元に保存した HTML を対象にしており、アクセス回避や地域偽装の仕組みは含みません。

## 3サイト向け実行方法

- `medicine.shop` は `Playwright` で直接取得できます。
- `okusurinavi` と `osakadou` は `local-html` エンジンを使い、手元ブラウザで表示した商品ページの HTML を `snapshots/` に保存して取り込みます。
- 設定例は `config/vendors.jp-sites.example.json`、実行手順は [3サイト実行手順](./docs/three-site-runbook.md) にあります。

## Phase 3 通知

- `price_change_events` は DB 反映時に自動で永続化されます。
- `node scripts/process-notifications.mjs` は未通知イベントから `notifications` を作成し、メールと Slack を処理します。
- 実送信前の確認は `NOTIFY_DRY_RUN=true` が安全です。
- メール送信は SMTP 環境変数、Slack は `SLACK_WEBHOOK_URL` または `notification_channels.destination` を使います。

## 公開 URL

外部から確認できる一時 URL を発行したい場合:

```bash
npm run preview:public
```

このコマンドは既に起動している Next.js 本体 (`http://127.0.0.1:3000`) を `localhost.run` 経由で公開し、その場で一時 URL を表示します。

プレビューサーバー (`4310`) を公開したい場合だけ:

```bash
PUBLIC_TARGET=preview npm run preview:public
```

## 3サイトを DB mode へ流し込む

ローカル DB を起動した状態で:

```bash
docker compose up -d
npm run db:three-sites
```

このコマンドは:

- DB スキーマと初期データを投入
- `config/vendors.json` の 3 サイト設定で日次ジョブを実行
- `sildenafil-50mg-20-tabs` と `sildenafil-100mg-4-tabs` の DB 観測値を更新

補足:

- `medicine.shop` は `Playwright` で直接取得します
- `okusurinavi` と `osakadou` は `snapshots/` の `local-html` を使います
- `snapshots/okusurinavi-pid-1.html` と `snapshots/osakadou-010648-viagra50mg.html` が無い場合、その 2 サイトは seed 済み DB データのまま残ります

## 注意

- このリポジトリは比較・情報提供サイトを前提にしています。
- 個人輸入、未承認薬、広告表現、比較表示は法務確認が必須です。
- Playwright / Firecrawl どちらの方式でも、実運用には対象業者ごとの抽出設定、利用規約確認、リーガルレビューが必要です。
