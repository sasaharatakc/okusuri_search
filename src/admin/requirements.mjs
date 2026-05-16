export const adminSidebarGroups = [
  {
    title: "運用状況",
    items: [
      {
        href: "/admin",
        label: "ダッシュボード",
        description: "取得件数、失敗、保留、更新を一目で把握"
      },
      {
        href: "/admin/crawls",
        label: "クロールジョブ",
        description: "日次ジョブ、失敗URL、再実行候補を確認"
      },
      {
        href: "/admin/price-events",
        label: "価格差分",
        description: "値上げ・値下げ・在庫変化を追跡"
      }
    ]
  },
  {
    title: "カタログ運用",
    items: [
      {
        href: "/admin/products",
        label: "商品マスタ",
        description: "公開商品、規格、比較グループ、注意文を管理"
      },
      {
        href: "/admin/vendors",
        label: "業者設定",
        description: "取得方式、送料ルール、URL、抽出設定を管理"
      },
      {
        href: "/admin/onboarding",
        label: "商品追加フロー",
        description: "新商品の登録、承認、日次取得への投入"
      },
      {
        href: "/admin/matching-queue",
        label: "マッチング保留",
        description: "自動紐付け候補の承認と差し戻し"
      }
    ]
  },
  {
    title: "通知・審査",
    items: [
      {
        href: "/admin/notifications",
        label: "通知ルール",
        description: "Slack、メール、配信条件、再送を管理"
      },
      {
        href: "/admin/compliance-queue",
        label: "法務レビュー",
        description: "表現審査、公開可否、差し戻し理由を管理"
      },
      {
        href: "/admin/audit-logs",
        label: "監査ログ",
        description: "誰が何を変えたかを追跡"
      },
      {
        href: "/admin/settings",
        label: "運用設定",
        description: "ジョブ時刻、しきい値、公開ポリシーを管理"
      }
    ]
  }
];

export const adminPageRequirements = {
  products: {
    eyebrow: "商品マスタ",
    title: "商品マスタ運用要件",
    description: "規格違い、ブランド違い、比較グループを崩さずに商品を追加するための運用要件です。",
    sections: [
      {
        title: "主機能",
        items: [
          "商品名、一般名、ブランド名、規格、内容量、カテゴリ、注意文を編集できる",
          "50mg / 100mg のような規格違いを別商品として公開・停止できる",
          "バイアグラ系、カマグラ系のような比較グループを管理できる",
          "公開前に compliance_status と is_active を切り替えられる"
        ]
      },
      {
        title: "必須フィールド",
        items: [
          "slug, display_name, generic_name, strength_text, package_size_text",
          "brand_name, dosage_form, summary_text, warning_text",
          "variant_group_key または同等の比較グループ識別子",
          "primary_image_url と公開確認ステータス"
        ]
      },
      {
        title: "受け入れ条件",
        items: [
          "同一成分でも規格が違えば別ページに出る",
          "比較ページにはその規格を扱う業者だけが並ぶ",
          "画像・注意文・カテゴリが未入力の商品は公開できない"
        ]
      }
    ]
  },
  vendors: {
    eyebrow: "業者設定",
    title: "業者設定と抽出運用要件",
    description: "URL管理だけでなく、送料ルール、取得方式、比較メモまで1か所で維持するための要件です。",
    sections: [
      {
        title: "主機能",
        items: [
          "vendor ごとに engine を playwright / local-html / manual から選べる",
          "shippingRules を fixed / free / threshold-free で設定できる",
          "offerMeta で badges, listedStrengthText, comparisonNote を持てる",
          "同一URLから 50mg と 100mg を別productSlugへ紐付けられる"
        ]
      },
      {
        title: "管理項目",
        items: [
          "display_name, homepage_url, country_code, is_active",
          "scrapeOptions, selectorConfig, localHtmlPath, vendorSku",
          "packageSize, productSlug, thresholdPercent",
          "法務審査状態、最終成功時刻、最終失敗理由"
        ]
      },
      {
        title: "受け入れ条件",
        items: [
          "設定変更後の次回日次ジョブから新URLが取得対象に入る",
          "送料ルールが総額と1錠単価に反映される",
          "同じ vendor の同じURLでも規格別に比較対象を分けられる"
        ]
      }
    ]
  },
  onboarding: {
    eyebrow: "商品追加フロー",
    title: "自動登録と日次取得の要件",
    description: "商品を登録したら次回ジョブで自動取得に乗る状態までを、運用キューとして定義します。",
    sections: [
      {
        title: "フロー",
        items: [
          "1. 商品ドラフト作成: 一般名、ブランド、規格、内容量、カテゴリを登録",
          "2. 業者URL追加: 各vendorのURL、packageSize、shippingRules、取得方式を登録",
          "3. 検証: local-html または live 取得で 1回テストし、価格・画像・規格を確認",
          "4. 公開承認: 法務と運営確認後に is_active を ON にする",
          "5. 自動投入: 有効化された listing は次回の日次ジョブで自動取得する"
        ]
      },
      {
        title: "自動化要件",
        items: [
          "登録完了済みかつ is_active = true の listing を daily job が自動走査する",
          "同一ページに複数規格がある場合は strength ごとに別 snapshot / 別 listing を持つ",
          "取得失敗時は crawl_jobs と crawl_job_items に記録し、再試行候補へ積む",
          "新規登録後の初回取得で matching_status, compliance_status, image 有無をチェックする"
        ]
      },
      {
        title: "将来拡張",
        items: [
          "CSV/Google Sheet/管理画面フォームからの商品一括追加",
          "自動生成された vendor config の差分レビュー",
          "商品登録直後の smoke job 自動実行",
          "商品ページの variant snapshot をブラウザ保存から取り込む補助UI"
        ]
      }
    ]
  },
  matchingQueue: {
    eyebrow: "マッチング保留",
    title: "自動紐付けレビュー要件",
    description: "抽出できた listing を誤公開しないための承認フロー要件です。",
    sections: [
      {
        title: "主機能",
        items: [
          "source_product_name と候補 product を並べて比較できる",
          "規格、ブランド、内容量、画像を横並びで確認できる",
          "approve / reject / create-new-product を1画面で行える",
          "confidence_score と自動提案理由を保持する"
        ]
      },
      {
        title: "受け入れ条件",
        items: [
          "承認後は vendor_listings.product_id が更新される",
          "reject 後は再提案抑止のため notes を残せる",
          "未処理件数がダッシュボード KPI に反映される"
        ]
      }
    ]
  },
  notifications: {
    eyebrow: "通知ルール",
    title: "通知配信要件",
    description: "価格更新の見逃しを防ぎつつ、誤通知と重複通知を抑えるための要件です。",
    sections: [
      {
        title: "主機能",
        items: [
          "管理者向け Slack / email 通知のON/OFF",
          "ユーザー向け price_down, restock, shipping_changed の条件設定",
          "配信失敗の再送と failed 状態の確認",
          "price_change_events から通知対象を生成するキュー管理"
        ]
      },
      {
        title: "受け入れ条件",
        items: [
          "同一 event の重複配信を防げる",
          "通知文面に商品名、業者名、総額、差分率、遷移先URLが入る",
          "配信ログは notifications テーブルに残る"
        ]
      }
    ]
  },
  complianceQueue: {
    eyebrow: "法務レビュー",
    title: "法務レビュー要件",
    description: "医薬品カテゴリの公開リスクを下げるため、商品・比較・コピーの審査ポイントを定義します。",
    sections: [
      {
        title: "主機能",
        items: [
          "product / listing / copy / comparison 単位でレビュー起票できる",
          "却下理由、再提出依頼、承認者、承認時刻を保持する",
          "危険表現、効能断定、比較広告リスクのチェック項目を持つ",
          "未承認の商品は公開停止できる"
        ]
      },
      {
        title: "受け入れ条件",
        items: [
          "pending 件数がダッシュボードで見える",
          "reject 時は商品ページ公開を止める",
          "review_type ごとの監査履歴が残る"
        ]
      }
    ]
  },
  auditLogs: {
    eyebrow: "監査ログ",
    title: "操作追跡要件",
    description: "誰がどの設定や商品を変更したかを追える状態にするための要件です。",
    sections: [
      {
        title: "記録対象",
        items: [
          "商品編集、業者設定変更、matching 承認、公開停止、通知設定変更",
          "変更前後の主要フィールド差分",
          "操作者、時刻、対象ID、画面、実行結果"
        ]
      },
      {
        title: "受け入れ条件",
        items: [
          "主要な公開系変更はすべて監査ログに残る",
          "障害調査時に listing / product / vendor 単位で検索できる"
        ]
      }
    ]
  },
  settings: {
    eyebrow: "運用設定",
    title: "全体設定要件",
    description: "日次ジョブ、比較ポリシー、表示ルールを管理画面から確認・調整するための要件です。",
    sections: [
      {
        title: "主機能",
        items: [
          "daily job の実行時刻と vendor ごとの有効/無効切替",
          "価格変動しきい値、通知しきい値、比較の優先ソート基準",
          "公開時の注意文テンプレートと法務文言テンプレート",
          "ローカル snapshot 運用時の保存規約と命名ルール"
        ]
      },
      {
        title: "受け入れ条件",
        items: [
          "設定変更が次回ジョブから反映される",
          "危険な変更は確認ステップまたは監査ログを必須にする"
        ]
      }
    ]
  }
};
