# Firecrawl セットアップ

## 1. 前提

このリポジトリの Firecrawl 実装は、2026-05-12 時点で確認できた Firecrawl 公式ドキュメントの v2 エンドポイントを前提にしています。

- ベース URL: `https://api.firecrawl.dev`
- `scrape`: `POST /v2/scrape`
- `map`: `POST /v2/map`
- `crawl`: `POST /v2/crawl`
- `crawl status`: `GET /v2/crawl/{id}`

## 2. 環境変数

```bash
cp .env.example .env
export FIRECRAWL_API_KEY=fc-your-api-key
```

## 3. 動作確認

```bash
node scripts/firecrawl-smoke.mjs https://firecrawl.dev
```

期待されること:
- `metadata.sourceURL`
- 取得ステータス
- markdown 抜粋

## 4. URL 発見

```bash
node scripts/firecrawl-map.mjs https://example.com
```

用途:
- 業者のカテゴリ URL 発見
- 商品詳細候補 URL の洗い出し

## 5. サイト構造調査

```bash
node scripts/firecrawl-crawl.mjs https://example.com
```

用途:
- テンプレート変化の把握
- 商品詳細ページ群の再調査

## 6. 日次価格取得

1. `config/vendors.example.json` を `config/vendors.json` にコピー
2. 対象 URL と抽出プロンプトを設定
3. 実行

```bash
cp config/vendors.example.json config/vendors.json
node scripts/run-daily-price-job.mjs
```

成果物:
- `var/runs/*.json`
- `var/diffs/*.json`
- `var/latest.json`
- `DATABASE_URL` がある場合は `price_observations` と `products.primary_image_url` にも反映

## 7. 抽出戦略

- まず `scrape` の JSON フォーマットで価格と商品画像 URL を直接抽出する
- 補助として markdown も同時取得し、トラブル時のデバッグに使う
- `images` フォーマットも取得し、抽出 JSON に画像 URL がない場合の fallback に使う
- 送料がページにない場合は `shippingAmount = null` にする

## 8. 実運用で必要な追加作業

- 業者ごとの抽出プロンプト調整
- 法務確認
- レート制限と費用監視
- 通知チャネルの本番接続
