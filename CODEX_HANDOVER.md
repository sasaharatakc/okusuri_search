# AI-Organization-OS 引継ぎメモ
更新日: 2026-05-25
---
# 現在の目的
オオサカ堂価格監視システム構築
目標
- オオサカ堂全商品収集
- 商品価格取得
- 価格履歴保存
- 最安値ランキング
- Streamlitダッシュボード
- 価格変動通知
- お薬なび対応
- 1000商品規模対応
---
# 完了済み
## DB
### products
商品マスタ
### competitor_prices
最新価格
### price_history
価格履歴
### price_changes
価格変動
### crawl_errors
取得エラー
### discovery_urls
カテゴリ探索URL
---
# 実装済み
## crawl_products_from_db.py
機能
- productsから対象取得
- CDP接続
- 既存タブ再利用
- オオサカ堂商品ページ取得
- 価格取得
- stock_status取得
- competitor_prices保存
- price_history保存
- crawl_errors保存
- failure_count管理
- Under Maintenance検知
動作確認済み
42商品取得
価格履歴133件
---
## product_discovery.py
機能
カテゴリURLから商品URL収集
現在
https://osakadou.cool/products/c?cid=670
男性ケア
取得
40商品
productsへ保存済み
---
# SQL
## 最安値ビュー
lowest_available_price_ranking
CREATE OR REPLACE VIEW lowest_available_price_ranking AS
SELECT DISTINCT ON (product_code)
    product_code,
    product_name,
    vendor,
    shipping_method,
    box_count,
    price_jpy,
    unit_box_price_jpy,
    stock_status,
    source_url,
    crawl_date,
    crawled_at
FROM competitor_prices
WHERE stock_status='通常販売'
ORDER BY
    product_code,
    unit_box_price_jpy ASC,
    price_jpy ASC;
---
# 現在取得できている商品数
products
42件
competitor_prices
44件
price_history
133件
---
# 商品名修正済み
OSコードのみだった商品を
title
h1
breadcrumb
から抽出して
products.product_name
更新済み
例
OS18098
→ テンテックスロイアル[HIMALAYA]｜ED治療
OS09521
→ クラチャイダムエクストラクトプラス｜毎日の健康(サプリ・食品)
---
# Streamlit
price_dashboard.py
途中で空ファイル化事故発生
現在修復途中
状態
wc -l price_dashboard.py
101行
存在確認済
grep
価格履歴グラフ
history = pd.read_sql
存在確認済
しかし
streamlitコマンドが見つからない
原因
仮想環境解除
---
# 次にやること
優先度A
① Streamlit復旧
source .venv/bin/activate
which python
which streamlit
streamlit run price_dashboard.py
---
② 価格履歴グラフ
price_history利用
商品選択
↓
価格推移
折れ線グラフ
---
③ 値下がりランキング
price_changes利用
降順表示
---
優先度B
④ オオサカ堂全カテゴリ収集
現在
cid=670のみ
追加候補
男性ケア
女性ケア
美容
ダイエット
ヘアケア
健康維持
スマートサプリ
全カテゴリ探索
---
⑤ 商品自動登録
product_discovery
→ products
自動追加
---
⑥ 商品名自動補正
title
h1
breadcrumb
優先
◆商品の注文
などは禁止
---
優先度C
⑦ Discord通知
価格変動
値下げ
入荷待ち解除
---
⑧ LINE通知
同上
---
優先度D
⑨ お薬なび対応
新Vendor
okusurinavi
追加
同一DB利用
vendor列で管理
---
# 技術スタック
Python
Playwright
CDP接続
PostgreSQL
Streamlit
BeautifulSoup
---
# DB名
ai_os
---
# PostgreSQL
dbname=ai_os
user=postgres
password=postgres
host=localhost
port=5432
---
# 現在の成功例
OS03346
バイアグラ50mg
価格取得成功
OS00029
バイアグラ100mg
価格取得成功
男性ケアカテゴリ
40商品発見成功
---
# Codexへの依頼
まず以下を実施
1.
仮想環境確認
2.
Streamlit復旧
3.
price_dashboard.py動作確認
4.
価格履歴グラフ実装
5.
値下がりランキング追加
6.
全カテゴリDiscovery開始
その後
1000商品規模へ拡張

保存:

nano CODEX_HANDOVER.md

貼り付け保存後、

codex

で開き、

CODEX_HANDOVER.md を読んで現在の状態を把握し、
優先度Aから順番に実装してください。

で引き継げます。
