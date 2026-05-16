# 管理画面 要件定義

## 1. 目的

- 商品追加、取得設定、差分確認、通知、法務審査を 1 つの管理画面で運用できるようにする
- `50mg / 100mg` の規格違い、`バイアグラ系 / カマグラ系` のブランド違いを崩さずに公開運用する
- 商品を登録したら次回の日次ジョブで自動取得対象に入る状態を作る

## 2. サイドバー情報設計

### 運用状況

- `/admin`
  - ダッシュボード
  - KPI、失敗件数、保留件数、直近更新の確認
- `/admin/crawls`
  - クロールジョブ
  - 日次ジョブ、失敗 URL、エラー原因の確認
- `/admin/price-events`
  - 価格差分
  - 値上げ、値下げ、送料変化、在庫変化の確認

### カタログ運用

- `/admin/products`
  - 商品マスタ
  - 商品基本情報、規格、比較グループ、公開状態の管理
- `/admin/vendors`
  - 業者設定
  - 取得方式、送料ルール、URL、snapshot、selector の管理
- `/admin/onboarding`
  - 商品追加フロー
  - 登録、検証、承認、自動取得投入までの運用
- `/admin/matching-queue`
  - マッチング保留
  - source listing と product の紐付け承認

### 通知・審査

- `/admin/notifications`
  - 通知ルール
  - Slack / Email / ユーザー通知条件の管理
- `/admin/compliance-queue`
  - 法務レビュー
  - 医薬品表現、比較広告、公開可否の審査
- `/admin/audit-logs`
  - 監査ログ
  - 変更履歴、操作者、差分の確認
- `/admin/settings`
  - 運用設定
  - 日次ジョブ時刻、比較ルール、文言テンプレートの管理

## 3. 共通要件

- すべての管理画面で最終更新時刻とデータソースを確認できる
- 主要操作は監査ログへ記録する
- 公開系操作は権限 `operator` 以上、法務承認や設定変更は `admin` を必須にする
- 詳細画面から元の商品ページ URL へ遷移できる

## 4. 機能要件

## 4.1 ダッシュボード

- 公開商品数、対象業者数、完了ジョブ数、マッチング保留数を表示
- 直近の crawl jobs、price events、matching queue を一覧表示
- 失敗の多い vendor と、法務 pending 件数を表示

受け入れ条件:
- 1 画面で今日の運用状況が把握できる
- 重大な failure があるときに 1 クリックで詳細へ遷移できる

## 4.2 クロールジョブ

- ジョブ一覧、vendor 絞り込み、状態絞り込み
- ジョブ詳細で URL 単位の成功/失敗、HTTP 状態、エラー内容を表示
- 失敗 URL の再実行候補を把握できる

受け入れ条件:
- どの vendor のどの商品が落ちたかを 1 分以内に特定できる

## 4.3 価格差分

- `price_down`, `price_up`, `shipping_changed`, `stock_changed`, `first_seen` を表示
- 前回価格、現在価格、差分率、通知状態を表示
- 商品詳細と vendor URL に飛べる

受け入れ条件:
- 他社価格更新を時系列で追える
- 通知済みか未送信かが判別できる

## 4.4 商品マスタ

- 基本情報: `display_name`, `generic_name`, `brand_name`, `strength_text`, `package_size_text`
- 公開情報: `summary_text`, `warning_text`, `primary_image_url`, `category`
- 比較情報: `variant_group_key`, `is_active`, `compliance_status`
- 規格違いの派生ページを関連付けられる

受け入れ条件:
- 50mg と 100mg を別ページで公開できる
- バイアグラ系とカマグラ系を別比較グループとして扱える

## 4.5 業者設定

- vendor の `engine`, `thresholdPercent`, `shippingRules`, `scrapeOptions`
- product listing ごとの `url`, `vendorSku`, `productSlug`, `packageSize`, `localHtmlPath`
- `offerMeta` で `badges`, `comparisonStatus`, `comparisonNote`, `listedStrengthText` を保持

受け入れ条件:
- 設定変更後の次回 daily job から自動取得対象に入る
- 総額計算に送料ルールが反映される

## 4.6 商品追加フロー

- 商品ドラフト作成
- vendor listing 追加
- test fetch 実行
- 法務・運営承認
- active 化して日次ジョブへ投入

受け入れ条件:
- 商品登録後に手動のコード変更なしでも daily job が走る設計に近づく
- 同一URLに複数規格がある場合も variant ごとに分けて投入できる

## 4.7 マッチング保留

- 抽出された source product と候補 product の比較
- approve / reject / create new product
- confidence と根拠メモを保存

受け入れ条件:
- 誤った product 紐付けを公開前に止められる

## 4.8 通知ルール

- 管理者向け Slack / Email 通知の配信設定
- ユーザー向け値下げ通知ルール
- 再送、失敗、重複抑止の状態確認

受け入れ条件:
- 同一 event の重複通知が発生しない

## 4.9 法務レビュー

- `product`, `listing`, `copy`, `comparison` 単位の審査
- status: `pending`, `approved`, `rejected`
- 却下理由、レビュー担当、レビュー日時の保存

受け入れ条件:
- 未承認の比較ページは公開停止できる

## 4.10 監査ログ

- 変更前後の主要フィールド差分を残す
- 誰がいつ何を変更したかを記録
- product / vendor / listing / review 単位で絞り込める

受け入れ条件:
- 公開系変更はすべて追跡可能

## 4.11 運用設定

- daily job 実行時刻
- 価格差分しきい値
- 比較ソート基準
- 注意文、法務文言テンプレート

受け入れ条件:
- 次回ジョブから設定変更が反映される

## 5. 非機能要件

- モバイルでも管理画面が崩れない
- 主要一覧は 200 行程度まで実用速度で描画できる
- 重要操作は確認ステップまたは監査ログを必須にする
- DB が落ちても fallback で画面骨格と要件確認ができる
