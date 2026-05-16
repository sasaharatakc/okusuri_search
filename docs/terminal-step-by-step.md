# ターミナルで進める手順

VS Code を使わなくても、ターミナルだけでこのプロジェクトを進められます。

## Step 1. 依存関係を確認する

必要なもの:

- Node.js
- npm
- Docker Desktop

依存関係をまだ入れていない場合:

```bash
npm install
```

## Step 2. 使い方を見る

```bash
./bin/price-monitor help
```

または:

```bash
make help
```

## Step 3. DB を起動して初期化する

```bash
./bin/price-monitor setup
```

分けて実行する場合:

```bash
./bin/price-monitor db-up
./bin/price-monitor db-seed
```

## Step 4. 開発サーバーを起動する

```bash
./bin/price-monitor dev
```

起動後に開く URL:

- `http://127.0.0.1:3000/`

## Step 5. テストを実行する

```bash
./bin/price-monitor test
```

## Step 6. 保存済み HTML を解析する

HTML を `snapshots/vendor-page.html` に置いたあと:

```bash
./bin/price-monitor analyze-html snapshots/vendor-page.html 20錠
```

`make` を使う場合:

```bash
make analyze-html FILE=snapshots/vendor-page.html BASE_PACKAGE_SIZE=20錠
```

主な出力:

- `packageOffers`
- `bestPackageOffer`
- `pricePerUnit`

## Step 7. 日次価格ジョブを実行する

```bash
./bin/price-monitor prices-daily
```

## よく使うコマンド

```bash
./bin/price-monitor help
./bin/price-monitor setup
./bin/price-monitor dev
./bin/price-monitor test
./bin/price-monitor analyze-html snapshots/vendor-page.html 20錠
./bin/price-monitor prices-daily
```
