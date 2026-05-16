# VS Code で進める手順

このプロジェクトは VS Code からそのまま進められるように設定済みです。

## Step 1. ワークスペースを開く

- VS Code で `/Users/user/Documents/New project` を開く
- 推奨拡張が表示されたらインストールする

## Step 2. DB を起動する

- `Terminal > Run Task...` を開く
- `Setup: Postgres Up` を実行する

## Step 3. DB を初期化する

- `Terminal > Run Task...`
- `Setup: DB Seed` を実行する

## Step 4. 画面を起動する

- `Run and Debug` を開く
- `Next.js Dev Server` を実行する
- ブラウザで `http://127.0.0.1:3000/` を開く

## Step 5. テストを確認する

- `Terminal > Run Task...`
- `Check: Tests` を実行する

## Step 6. セット価格の HTML 解析を試す

- 商品ページ HTML を `snapshots/vendor-page.html` に保存する
- `Terminal > Run Task...`
- `Tool: Analyze Local HTML` を実行する

出力される主な項目:

- `packageOffers`: 見つかったセット価格一覧
- `bestPackageOffer`: 最も単価が安いセット
- `pricePerUnit`: 1錠あたりの単価

## Step 7. このプロジェクトで次に作る順番

1. `config/vendors.json` を実データ向けに用意する
2. 対象商品の HTML サンプルを集める
3. `scripts/analyze-local-price-html.mjs` で抽出精度を確認する
4. サイトごとの差分に合わせて抽出ロジックを追加する
5. `npm run prices:daily` で日次ジョブへつなぐ
6. 商品詳細画面で単価表示を確認する
