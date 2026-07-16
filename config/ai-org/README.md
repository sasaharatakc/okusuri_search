# medicine.shop AI組織 / n8n 用定義

medicine.shop の PR・SEO・SEM・SNS・Citation・Compliance・Analytics・Reporting を担う
AIエージェント組織（1 Director + 7 Manager + 58 Specialist = 66 エージェント）を、
n8n で利用できる JSON として定義したものです。

## ファイル

| ファイル | 用途 |
| --- | --- |
| `medicine-shop-ai-org.json` | **エージェント定義レジストリ**。全66エージェントのシステムプロンプト、共通コア、ガードレール、承認ゲート、品質ゲート、エスカレーション、連携サービス、スケジュール、公開ワークフロー、引き継ぎスキーマ、KPI定義を格納。 |
| `medicine-shop-ai-org.n8n-workflow.json` | **インポート可能な n8n ワークフロー**。PR Director を supervisor、7 Manager を Agent Tool として接続した実体。 |

## n8n への取り込み

### 1. ワークフローをインポート
n8n 画面右上の `⋮` → **Import from File** で
`medicine-shop-ai-org.n8n-workflow.json` を読み込みます。

### 2. 認証情報を設定
`Claude Opus 4.8` ノードを開き、Anthropic の認証情報を割り当てます
（JSON 内の `REPLACE_WITH_YOUR_CREDENTIAL_ID` は自動で差し替えられます）。

### 3. Specialist を展開
ワークフローには Director + 7 Manager を同梱しています。
各 Manager 配下の Specialist（合計58名）の完全なプロンプトは
`medicine-shop-ai-org.json` の `agents[]` にあります。
Manager ごとにサブワークフロー化し、同じ **Agent Tool パターン**で
Specialist を接続してください。

各エージェントの実効システムプロンプトは次で構築します。

```
effective_system_prompt = common_core + "\n\n" + agents[].systemPrompt
```

## レジストリの構造

- `common_core` … 全AI共通の絶対原則・出力形式・品質スコア
- `global_settings` … 既定モデル・温度・品質しきい値・1日の承認件数上限
- `guardrails` … 人間承認が必須の操作、禁止行為、不確実時の対応
- `approval_gate` … 承認者・自動エスカレーション条件・自動公開ブロック条件
- `quality_gate` … 品質スコア5軸と自己修正/差し戻しのしきい値
- `escalation_matrix` … Specialist → Manager → Director → 人間 の流れ
- `integrations` … GA4 / Search Console / Google Ads / LINE / SNS API など（現状すべて未接続）
- `schedule` … 06:00 内部監視 / 08:00 Manager統合 / 09:00 Director判断 / 18:00 日次報告
- `publication_workflow` … 公開までの17ステップ
- `handoff_schema` … AI間の標準引き継ぎJSON
- `kpi_definitions` … 主要KPIの定義と担当
- `agents[]` … 全66エージェント（`id` / `name` / `role` / `manager` / `model` / `systemPrompt`）

## 安全上の注意

- 公開・広告出稿・予算変更・外部送信・削除・価格変更は **人間承認なしで実行しない**。
- コンプライアンス判定が **RED / BLACK の案件は自動公開しない**。
- 個人輸入・未承認薬・広告表現・比較表示は **法務／薬機法／FDA の確認が必須**。
- AIの判定は法的助言ではありません。重大案件は必ず専門家へ回してください。
