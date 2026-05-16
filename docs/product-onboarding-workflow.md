# 商品追加フロー

## 方針

- `config/vendors.json` に product listing を追加したら、次回 `prices:daily` で自動取得対象に入る
- 公開ページ側は `products` と `vendor_listings` がそろっていれば DB mode で表示できる
- 同一ページに複数規格がある場合は `50mg / 100mg` ごとに別 listing として登録する

## 追加の最短手順

1. 商品マスタを作る
   - slug
   - display_name
   - generic_name
   - brand_name
   - strength_text
   - package_size_text
   - category

2. vendor listing を作る
   - vendor
   - productSlug
   - url
   - packageSize
   - vendorSku
   - shippingRules
   - offerMeta

3. 取得方式を決める
   - `playwright`
   - `local-html`
   - `manual`

4. 初回検証をする
   - `PRICE_CONFIG_PATH=./config/vendors.json node scripts/run-daily-price-job.mjs`
   - `cat var/latest.json`
   - 商品ページで価格、送料、総額、単価を確認

5. DB に反映する
   - `npm run db:three-sites`

## 同一URLに複数規格がある場合

例:

- `https://okusurinavi.shop/detail.php?pid=5#item_top`
  - `kamagra-gold-50mg-4-tabs`
  - `kamagra-gold-100mg-4-tabs`

この場合は、規格ごとに別の snapshot を持つ運用が安全です。

- `snapshots/okusurinavi-pid-5-50mg.html`
- `snapshots/okusurinavi-pid-5-100mg.html`

## 送料ルール

現状の実装では product ごとに次の送料ルールを設定できます。

- `fixed`
- `free`
- `threshold-free`

例:

```json
{
  "shippingRules": {
    "mode": "threshold-free",
    "threshold": 10000,
    "flatAmount": 800
  }
}
```

## 商品を登録したら勝手に抽出したい場合

理想フローは次です。

1. 管理画面で商品ドラフトを登録する
2. vendor URL を紐付ける
3. `is_active=true` にする
4. daily job が自動で拾う
5. 初回結果が `matching_queue` と `compliance_queue` を通る
6. 承認後に公開ページへ出す

この repo ではすでに 4 の部分は近い状態です。足りないのは 1-3 を管理画面から編集できる UI と API です。

## 今後追加したい自動化

- 商品登録フォームから `config` を生成する
- 同一URLの variant snapshot をブラウザからアップロードする
- 商品登録直後に smoke job を自動実行する
- 抽出結果を人手承認してから公開に反映する
