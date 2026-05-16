# Three-Site Runbook

この手順は、次の 3 サイトを同じパイプラインに載せるための運用手順です。

- `https://medicine.shop/productdetail/PROD-146`
- `https://medicine.shop/productdetail/PROD-104`
- `https://okusurinavi.shop/detail.php?pid=1#item_top`
- `https://okusurinavi.shop/detail.php?pid=5#item_top`
- `https://osakadou.cool/detail/010648_viagra50mg.html#OS03346`
- `https://osakadou.cool/detail/000061_viagra100mg.html#OS00004`
- `https://osakadou.cool/detail/006758_kamagra.html#OS00050`

## 方針

- `medicine.shop`
  - `Playwright` で直接取得
- `okusurinavi`
  - ブラウザで表示できる HTML を手元保存して `local-html` で解析
- `osakadou`
  - ブラウザで表示できる HTML を手元保存して `local-html` で解析

この構成は、相手サイトのアクセス制御を回避せずに、手元で閲覧できるページを比較パイプラインへ流し込むためのものです。

## 事前準備

1. `config/vendors.jp-sites.example.json` を `config/vendors.json` にコピーする
2. `snapshots/` ディレクトリを作る
3. `okusurinavi` と `osakadou` の商品ページを自分のブラウザで開く
4. ページの HTML を `snapshots/` 配下へ保存する

例:

- `snapshots/okusurinavi-pid-1-50mg.html`
- `snapshots/okusurinavi-pid-1-100mg.html`
- `snapshots/okusurinavi-pid-5-50mg.html`
- `snapshots/okusurinavi-pid-5-100mg.html`
- `snapshots/osakadou-010648-viagra50mg.html`
- `snapshots/osakadou-000061-viagra100mg.html`
- `snapshots/osakadou-006758-kamagra-50mg.html`
- `snapshots/osakadou-006758-kamagra-100mg.html`

## 実行

```bash
cp config/vendors.jp-sites.example.json config/vendors.json
mkdir -p snapshots var
npx playwright install chromium
PRICE_CONFIG_PATH=./config/vendors.json node scripts/run-daily-price-job.mjs
```

DB mode まで一気に切り替える場合:

```bash
docker compose up -d
npm run db:three-sites
```

この設定では:

- `https://medicine.shop/productdetail/PROD-146` は `sildenafil-100mg-4-tabs`
- `https://medicine.shop/productdetail/PROD-104` は `kamagra-gold-100mg-4-tabs`
- `https://okusurinavi.shop/detail.php?pid=1#item_top` は `sildenafil-50mg-20-tabs`
- `https://okusurinavi.shop/detail.php?pid=1#item_top` の 100mg snapshot は `sildenafil-100mg-4-tabs`
- `https://okusurinavi.shop/detail.php?pid=5#item_top` は `kamagra-gold-50mg-4-tabs` と `kamagra-gold-100mg-4-tabs`
- `https://osakadou.cool/detail/010648_viagra50mg.html#OS03346` は `sildenafil-50mg-20-tabs`
- `https://osakadou.cool/detail/000061_viagra100mg.html#OS00004` は `sildenafil-100mg-4-tabs`
- `https://osakadou.cool/detail/006758_kamagra.html#OS00050` は `kamagra-gold-50mg-4-tabs` と `kamagra-gold-100mg-4-tabs`

へ入ります。つまり 50mg と 100mg は別商品として DB 上でも分離され、`バイアグラ系` と `カマグラゴールド系` も別比較グループとして扱えます。

## 保存後の確認

直近のスナップショット:

```bash
cat var/latest.json
```

差分:

```bash
ls var/diffs
```

HTML 単体の解析:

```bash
npm run prices:analyze-html -- ./snapshots/okusurinavi-pid-5-100mg.html --base-package-size=4錠
npm run prices:analyze-html -- ./snapshots/osakadou-010648-viagra50mg.html --base-package-size=4錠
```

## 補足

- `medicine.shop` 側も必要なら `local-html` に切り替えられます
- `local-html` は価格表や数量別価格が本文に見えていれば `packageOffers` を生成します
- HTML は商品ページを表示した状態で保存してください
- 同一URLに 50mg と 100mg が混在する場合は、規格ごとに別 snapshot を作る運用が安全です
