import { resolveProductImageUrl } from "../catalog/media.mjs";

const categories = [
  {
    slug: "ed",
    label: "ED治療",
    shortLabel: "ED",
    description: "PDE5 阻害薬系の比較をまとめたカテゴリです。送料込み総額と配送速度の差が出やすい領域です。",
    sortOrder: 1
  },
  {
    slug: "aga",
    label: "AGA・育毛",
    shortLabel: "AGA",
    description: "継続購入が多いため、価格推移と値下げ通知の相性が高いカテゴリです。",
    sortOrder: 2
  },
  {
    slug: "beauty",
    label: "美容・皮膚",
    shortLabel: "美容",
    description: "価格だけでなく、在庫切れや発送条件の違いが比較ポイントになるカテゴリです。",
    sortOrder: 3
  }
];

const vendors = [
  {
    id: "vendor-medvault",
    slug: "osakadou",
    name: "オオサカ堂",
    country: "JP",
    homepageUrl: "https://osakadou.cool/",
    shippingPolicy: "送料・配送条件は販売元ページで要確認",
    status: "stable"
  },
  {
    id: "vendor-lifedirect",
    slug: "medicine-shop",
    name: "お薬ショップ",
    country: "JP",
    homepageUrl: "https://medicine.shop/",
    shippingPolicy: "送料・配送条件は販売元ページで要確認",
    status: "stable"
  },
  {
    id: "vendor-zenpill",
    slug: "okusurinavi",
    name: "お薬なび",
    country: "JP",
    homepageUrl: "https://okusurinavi.shop/",
    shippingPolicy: "送料・配送条件は販売元ページで要確認",
    status: "slow-delivery"
  }
];

const products = [
  {
    id: "prod-tadalafil-20mg-20",
    slug: "tadalafil-20mg-20-tabs",
    name: "タダラフィル 20mg 20錠",
    genericName: "タダラフィル",
    brandName: "Cialis generic",
    categorySlug: "ed",
    dosageForm: "tablet",
    strength: "20mg",
    packageSize: "20 tablets",
    summary: "送料込み総額と配送条件の差が分かりやすい定番比較商品です。",
    warning: "個人輸入は自己責任であり、服用の可否は医療専門家へ相談が必要な場合があります。",
    alertCount: 128,
    priceHistory: [
      { date: "05-06", total: 4680 },
      { date: "05-07", total: 4580 },
      { date: "05-08", total: 4510 },
      { date: "05-09", total: 4490 },
      { date: "05-10", total: 4350 },
      { date: "05-11", total: 4290 },
      { date: "05-12", total: 4290 }
    ],
    offers: [
      {
        vendorId: "vendor-medvault",
        itemPrice: 3980,
        shippingPrice: 0,
        totalPrice: 3980,
        stockStatus: "在庫あり",
        eta: "最短8-10日",
        dispatch: "72時間以内発送",
        updatedAt: "2026-05-12 08:22",
        sourceUrl: "https://example.com/products/tadalafil-20mg-20-tabs-medvault",
        badges: ["参考最安", "追跡あり"]
      },
      {
        vendorId: "vendor-lifedirect",
        itemPrice: 3600,
        shippingPrice: 690,
        totalPrice: 4290,
        stockStatus: "在庫あり",
        eta: "最短6-9日",
        dispatch: "48時間以内発送",
        updatedAt: "2026-05-12 08:15",
        sourceUrl: "https://example.com/products/tadalafil-20mg-20-tabs",
        badges: ["送料固定", "本日更新"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 3210,
        shippingPrice: 1290,
        totalPrice: 4500,
        stockStatus: "残りわずか",
        eta: "最短10-14日",
        dispatch: "5営業日以内",
        updatedAt: "2026-05-12 07:00",
        sourceUrl: "https://example.com/products/tadalafil-20mg-20-tabs-zenpill",
        badges: ["本体最安", "送料高め"]
      }
    ]
  },
  {
    id: "prod-sildenafil-50mg-20",
    slug: "sildenafil-50mg-20-tabs",
    name: "バイアグラ 50mg 4錠比較",
    genericName: "シルデナフィル",
    brandName: "バイアグラ系",
    categorySlug: "ed",
    dosageForm: "tablet",
    strength: "50mg",
    packageSize: "4錠",
    summary: "バイアグラ 50mg を扱う業者だけを掲載しています。送料と発送条件の差が大きいため、総額と1錠単価を同時に確認できるようにしています。",
    warning: "このページにはバイアグラ 50mg を扱う販売元のみ掲載しています。100mg は別ページで確認してください。",
    alertCount: 5,
    priceHistory: [
      { date: "05-09", total: 6710 },
      { date: "05-10", total: 6640 },
      { date: "05-11", total: 6580 },
      { date: "05-12", total: 6550 },
      { date: "05-13", total: 6530 },
      { date: "05-14", total: 6510 },
      { date: "05-15", total: 6500 }
    ],
    offers: [
      {
        vendorId: "vendor-zenpill",
        itemPrice: 5500,
        shippingPrice: 1000,
        totalPrice: 6500,
        stockStatus: "在庫あり",
        eta: "7日-14日前後",
        dispatch: "全国一律送料1,000円",
        updatedAt: "2026-05-16 12:10",
        sourceUrl: "https://okusurinavi.shop/detail.php?pid=1#item_top",
        sourceProductName: "【ED治療薬】 バイアグラ 50mg",
        listedStrengthText: "50mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "4錠は送料1,000円が別途必要です。1万円以上の購入時は送料無料条件があります。",
        badges: ["実URL", "50mg", "送料1,000円"]
      },
      {
        vendorId: "vendor-medvault",
        itemPrice: 8723,
        shippingPrice: 0,
        totalPrice: 8723,
        stockStatus: "在庫あり",
        eta: "約7-14日",
        dispatch: "国際追跡郵便",
        updatedAt: "2026-05-16 12:10",
        sourceUrl: "https://osakadou.cool/detail/010648_viagra50mg.html#OS03346",
        sourceProductName: "バイアグラ 50mg 1箱4錠",
        listedStrengthText: "50mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "最安の国際追跡郵便 1箱4錠構成を掲載しています。",
        badges: ["実URL", "50mg", "送料込み"]
      }
    ]
  },
  {
    id: "prod-sildenafil-100mg-4",
    slug: "sildenafil-100mg-4-tabs",
    name: "バイアグラ 100mg 4錠比較",
    genericName: "シルデナフィル",
    brandName: "バイアグラ系",
    categorySlug: "ed",
    dosageForm: "tablet",
    strength: "100mg",
    packageSize: "4錠",
    summary: "バイアグラ 100mg の4錠構成を3社で比較するページです。お薬ショップの送料条件と、他2社の総額差を同じ表で確認できます。",
    warning: "このページにはバイアグラ 100mg を扱う販売元のみ掲載しています。50mg は別ページで確認してください。",
    alertCount: 4,
    priceHistory: [
      { date: "05-09", total: 6290 },
      { date: "05-10", total: 6250 },
      { date: "05-11", total: 6200 },
      { date: "05-12", total: 6180 },
      { date: "05-13", total: 6150 },
      { date: "05-14", total: 6120 },
      { date: "05-15", total: 6100 }
    ],
    offers: [
      {
        vendorId: "vendor-lifedirect",
        itemPrice: 5300,
        shippingPrice: 800,
        totalPrice: 6100,
        stockStatus: "在庫あり",
        eta: "通常10-14日で発送予定",
        dispatch: "1万円未満は送料800円",
        updatedAt: "2026-05-16 12:15",
        sourceUrl: "https://medicine.shop/productdetail/PROD-146",
        sourceProductName: "バイアグラ 100mg (シルデナフィル) │ 使用方法と注意事項",
        listedStrengthText: "100mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "4錠構成は本体5,300円、1万円未満のため送料800円を加算しています。",
        badges: ["実URL", "100mg", "送料800円"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 6890,
        shippingPrice: 1000,
        totalPrice: 7890,
        stockStatus: "在庫あり",
        eta: "7日-14日前後",
        dispatch: "全国一律送料1,000円",
        updatedAt: "2026-05-16 12:15",
        sourceUrl: "https://okusurinavi.shop/detail.php?pid=1#item_top",
        sourceProductName: "【ED治療薬】 バイアグラ 100mg",
        listedStrengthText: "100mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "4錠構成は送料1,000円を含めた総額で比較しています。",
        badges: ["実URL", "100mg", "送料1,000円"]
      },
      {
        vendorId: "vendor-medvault",
        itemPrice: 9861,
        shippingPrice: 0,
        totalPrice: 9861,
        stockStatus: "在庫あり",
        eta: "約7-14日",
        dispatch: "国際追跡郵便",
        updatedAt: "2026-05-16 12:15",
        sourceUrl: "https://osakadou.cool/detail/000061_viagra100mg.html#OS00004",
        sourceProductName: "バイアグラ 100mg 1箱4錠",
        listedStrengthText: "100mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "通常販売の国際追跡郵便 1箱4錠構成を掲載しています。",
        badges: ["実URL", "100mg", "送料込み"]
      }
    ]
  },
  {
    id: "prod-kamagra-50mg-4",
    slug: "kamagra-gold-50mg-4-tabs",
    name: "カマグラゴールド 50mg 4錠比較",
    genericName: "シルデナフィル",
    brandName: "カマグラゴールド系",
    categorySlug: "ed",
    dosageForm: "tablet",
    strength: "50mg",
    packageSize: "4錠",
    summary: "カマグラゴールド 50mg を扱う2社だけを掲載しています。送料無料商品のため、価格と総額がそのまま比較できます。",
    warning: "このページにはカマグラゴールド 50mg を扱う販売元のみ掲載しています。100mg は別ページで確認してください。",
    alertCount: 3,
    priceHistory: [
      { date: "05-09", total: 2050 },
      { date: "05-10", total: 2010 },
      { date: "05-11", total: 1980 },
      { date: "05-12", total: 1960 },
      { date: "05-13", total: 1948 },
      { date: "05-14", total: 1935 },
      { date: "05-15", total: 1798 }
    ],
    offers: [
      {
        vendorId: "vendor-medvault",
        itemPrice: 1798,
        shippingPrice: 0,
        totalPrice: 1798,
        stockStatus: "在庫あり",
        eta: "約7-14日",
        dispatch: "国際追跡郵便",
        updatedAt: "2026-05-16 12:20",
        sourceUrl: "https://osakadou.cool/detail/006758_kamagra.html#OS00050",
        sourceProductName: "カマグラゴールド 50mg 1箱4錠",
        listedStrengthText: "50mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "国際追跡郵便の1箱4錠構成を掲載しています。",
        badges: ["実URL", "50mg", "送料込み"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 1926,
        shippingPrice: 0,
        totalPrice: 1926,
        stockStatus: "在庫あり",
        eta: "7日-14日前後",
        dispatch: "送料無料",
        updatedAt: "2026-05-16 12:20",
        sourceUrl: "https://okusurinavi.shop/detail.php?pid=5#item_top",
        sourceProductName: "〖送料無料〗カマグラゴールド 50mg",
        listedStrengthText: "50mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "送料無料商品のため、表示価格がそのまま総額です。",
        badges: ["実URL", "50mg", "送料無料"]
      }
    ]
  },
  {
    id: "prod-kamagra-100mg-4",
    slug: "kamagra-gold-100mg-4-tabs",
    name: "カマグラゴールド 100mg 4錠比較",
    genericName: "シルデナフィル",
    brandName: "カマグラゴールド系",
    categorySlug: "ed",
    dosageForm: "tablet",
    strength: "100mg",
    packageSize: "4錠",
    summary: "カマグラゴールド 100mg を3社で比較するページです。送料無料ページと送料加算ページを同じ総額基準で並べています。",
    warning: "このページにはカマグラゴールド 100mg を扱う販売元のみ掲載しています。50mg は別ページで確認してください。",
    alertCount: 6,
    priceHistory: [
      { date: "05-09", total: 2070 },
      { date: "05-10", total: 2035 },
      { date: "05-11", total: 2008 },
      { date: "05-12", total: 1980 },
      { date: "05-13", total: 1955 },
      { date: "05-14", total: 1924 },
      { date: "05-15", total: 1901 }
    ],
    offers: [
      {
        vendorId: "vendor-medvault",
        itemPrice: 1901,
        shippingPrice: 0,
        totalPrice: 1901,
        stockStatus: "在庫あり",
        eta: "約7-14日",
        dispatch: "国際追跡郵便",
        updatedAt: "2026-05-16 12:20",
        sourceUrl: "https://osakadou.cool/detail/006758_kamagra.html#OS00050",
        sourceProductName: "カマグラゴールド 100mg 1箱4錠",
        listedStrengthText: "100mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "国際追跡郵便の1箱4錠構成を掲載しています。",
        badges: ["実URL", "100mg", "送料込み"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 2116,
        shippingPrice: 0,
        totalPrice: 2116,
        stockStatus: "在庫あり",
        eta: "7日-14日前後",
        dispatch: "送料無料",
        updatedAt: "2026-05-16 12:20",
        sourceUrl: "https://okusurinavi.shop/detail.php?pid=5#item_top",
        sourceProductName: "〖送料無料〗カマグラゴールド 100mg",
        listedStrengthText: "100mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "送料無料商品のため、表示価格がそのまま総額です。",
        badges: ["実URL", "100mg", "送料無料"]
      },
      {
        vendorId: "vendor-lifedirect",
        itemPrice: 1550,
        shippingPrice: 800,
        totalPrice: 2350,
        stockStatus: "在庫あり",
        eta: "通常10-14日で発送予定",
        dispatch: "1万円未満は送料800円",
        updatedAt: "2026-05-16 12:20",
        sourceUrl: "https://medicine.shop/productdetail/PROD-104",
        sourceProductName: "カマグラゴールド 100mg｜シルデナフィルによる勃起不全治療",
        listedStrengthText: "100mg",
        listedPackageText: "4錠",
        comparisonStatus: "比較対象",
        comparisonNote: "4錠構成は本体1,550円、1万円未満のため送料800円を加算しています。",
        badges: ["実URL", "100mg", "送料800円"]
      }
    ]
  },
  {
    id: "prod-finasteride-1mg-30",
    slug: "finasteride-1mg-30-tabs",
    name: "フィナステリド 1mg 30錠",
    genericName: "フィナステリド",
    brandName: "Propecia generic",
    categorySlug: "aga",
    dosageForm: "tablet",
    strength: "1mg",
    packageSize: "30 tablets",
    summary: "通知登録率が高く、日次価格差分の効果が分かりやすい商品です。",
    warning: "継続服用の可否や副作用は医療専門家へ確認が必要です。",
    alertCount: 204,
    priceHistory: [
      { date: "05-06", total: 2810 },
      { date: "05-07", total: 2810 },
      { date: "05-08", total: 2740 },
      { date: "05-09", total: 2740 },
      { date: "05-10", total: 2690 },
      { date: "05-11", total: 2690 },
      { date: "05-12", total: 2610 }
    ],
    offers: [
      {
        vendorId: "vendor-medvault",
        itemPrice: 2610,
        shippingPrice: 0,
        totalPrice: 2610,
        stockStatus: "在庫あり",
        eta: "最短7-9日",
        dispatch: "24時間以内発送",
        updatedAt: "2026-05-12 08:30",
        sourceUrl: "https://example.com/products/finasteride-1mg-30-tabs-medvault",
        badges: ["総額最安", "当日発送"]
      },
      {
        vendorId: "vendor-lifedirect",
        itemPrice: 1920,
        shippingPrice: 690,
        totalPrice: 2610,
        stockStatus: "在庫あり",
        eta: "最短6-8日",
        dispatch: "48時間以内発送",
        updatedAt: "2026-05-12 08:18",
        sourceUrl: "https://example.com/products/finasteride-1mg-30-tabs",
        badges: ["同額最安", "追跡あり"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 2130,
        shippingPrice: 980,
        totalPrice: 3110,
        stockStatus: "在庫あり",
        eta: "最短11-14日",
        dispatch: "4営業日以内",
        updatedAt: "2026-05-11 21:45",
        sourceUrl: "https://example.com/products/finasteride-1mg-30-tabs-zenpill",
        badges: ["配送遅め"]
      }
    ]
  },
  {
    id: "prod-dutasteride-05mg-30",
    slug: "dutasteride-05mg-30-capsules",
    name: "デュタステリド 0.5mg 30カプセル",
    genericName: "デュタステリド",
    brandName: "Avodart generic",
    categorySlug: "aga",
    dosageForm: "capsule",
    strength: "0.5mg",
    packageSize: "30 capsules",
    summary: "カテゴリ内での価格差が比較的小さく、配送条件が選択基準になりやすい商品です。",
    warning: "継続利用や切替は医療専門家へ確認が必要です。",
    alertCount: 116,
    priceHistory: [
      { date: "05-06", total: 3160 },
      { date: "05-07", total: 3090 },
      { date: "05-08", total: 3090 },
      { date: "05-09", total: 3040 },
      { date: "05-10", total: 3010 },
      { date: "05-11", total: 2980 },
      { date: "05-12", total: 2940 }
    ],
    offers: [
      {
        vendorId: "vendor-lifedirect",
        itemPrice: 2250,
        shippingPrice: 690,
        totalPrice: 2940,
        stockStatus: "在庫あり",
        eta: "最短6-8日",
        dispatch: "48時間以内発送",
        updatedAt: "2026-05-12 08:26",
        sourceUrl: "https://example.com/products/dutasteride-05mg-30-capsules",
        badges: ["総額最安", "更新新しい"]
      },
      {
        vendorId: "vendor-medvault",
        itemPrice: 2880,
        shippingPrice: 0,
        totalPrice: 2880,
        stockStatus: "在庫あり",
        eta: "最短8-10日",
        dispatch: "24時間以内発送",
        updatedAt: "2026-05-12 08:02",
        sourceUrl: "https://example.com/products/dutasteride-05mg-30-capsules-medvault",
        badges: ["送料無料条件内", "発送早め"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 2590,
        shippingPrice: 680,
        totalPrice: 3270,
        stockStatus: "在庫あり",
        eta: "最短10-13日",
        dispatch: "4営業日以内",
        updatedAt: "2026-05-11 20:55",
        sourceUrl: "https://example.com/products/dutasteride-05mg-30-capsules-zenpill",
        badges: ["在庫安定"]
      }
    ]
  },
  {
    id: "prod-tretinoin-005-20g",
    slug: "tretinoin-005-cream-20g",
    name: "トレチノイン 0.05% 20g",
    genericName: "トレチノイン",
    brandName: "Retino cream",
    categorySlug: "beauty",
    dosageForm: "cream",
    strength: "0.05%",
    packageSize: "20g",
    summary: "在庫状況の変動が大きく、総額だけでなく入荷状況の比較が重要です。",
    warning: "刺激感や使用方法に注意が必要です。公開表現は法務審査前提です。",
    alertCount: 82,
    priceHistory: [
      { date: "05-06", total: 2360 },
      { date: "05-07", total: 2360 },
      { date: "05-08", total: 2360 },
      { date: "05-09", total: 2280 },
      { date: "05-10", total: 2280 },
      { date: "05-11", total: 2140 },
      { date: "05-12", total: 2140 }
    ],
    offers: [
      {
        vendorId: "vendor-medvault",
        itemPrice: 1880,
        shippingPrice: 0,
        totalPrice: 1880,
        stockStatus: "在庫切れ",
        eta: "入荷待ち",
        dispatch: "未定",
        updatedAt: "2026-05-12 07:50",
        sourceUrl: "https://example.com/products/tretinoin-005-cream-20g-medvault",
        badges: ["価格は安い", "在庫切れ"]
      },
      {
        vendorId: "vendor-lifedirect",
        itemPrice: 1450,
        shippingPrice: 690,
        totalPrice: 2140,
        stockStatus: "在庫あり",
        eta: "最短6-8日",
        dispatch: "48時間以内発送",
        updatedAt: "2026-05-12 08:10",
        sourceUrl: "https://example.com/products/tretinoin-005-cream-20g",
        badges: ["本日更新", "総額安定"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 1710,
        shippingPrice: 920,
        totalPrice: 2630,
        stockStatus: "在庫あり",
        eta: "最短10-12日",
        dispatch: "3営業日以内",
        updatedAt: "2026-05-11 20:40",
        sourceUrl: "https://example.com/products/tretinoin-005-cream-20g-zenpill",
        badges: ["在庫安定"]
      }
    ]
  },
  {
    id: "prod-hydroquinone-4-20g",
    slug: "hydroquinone-4-cream-20g",
    name: "ハイドロキノン 4% 20g",
    genericName: "ハイドロキノン",
    brandName: "Hydroquinone cream",
    categorySlug: "beauty",
    dosageForm: "cream",
    strength: "4%",
    packageSize: "20g",
    summary: "美容カテゴリの中では比較店舗数が多く、価格差も見えやすい商品です。",
    warning: "刺激感や禁忌の確認が必要です。比較ページでは注意喚起を優先して表示します。",
    alertCount: 74,
    priceHistory: [
      { date: "05-06", total: 2520 },
      { date: "05-07", total: 2520 },
      { date: "05-08", total: 2450 },
      { date: "05-09", total: 2390 },
      { date: "05-10", total: 2320 },
      { date: "05-11", total: 2290 },
      { date: "05-12", total: 2210 }
    ],
    offers: [
      {
        vendorId: "vendor-lifedirect",
        itemPrice: 1520,
        shippingPrice: 690,
        totalPrice: 2210,
        stockStatus: "在庫あり",
        eta: "最短6-8日",
        dispatch: "48時間以内発送",
        updatedAt: "2026-05-12 08:12",
        sourceUrl: "https://example.com/products/hydroquinone-4-cream-20g",
        badges: ["総額最安", "本日更新"]
      },
      {
        vendorId: "vendor-medvault",
        itemPrice: 2280,
        shippingPrice: 0,
        totalPrice: 2280,
        stockStatus: "在庫あり",
        eta: "最短8-10日",
        dispatch: "72時間以内発送",
        updatedAt: "2026-05-12 08:01",
        sourceUrl: "https://example.com/products/hydroquinone-4-cream-20g-medvault",
        badges: ["送料無料条件内"]
      },
      {
        vendorId: "vendor-zenpill",
        itemPrice: 1790,
        shippingPrice: 790,
        totalPrice: 2580,
        stockStatus: "在庫あり",
        eta: "最短10-13日",
        dispatch: "4営業日以内",
        updatedAt: "2026-05-11 21:05",
        sourceUrl: "https://example.com/products/hydroquinone-4-cream-20g-zenpill",
        badges: ["在庫安定"]
      }
    ]
  }
];

const priceEvents = [
  {
    id: "evt-001",
    changedAt: "2026-05-12 08:18",
    productSlug: "tadalafil-20mg-20-tabs",
    productName: "タダラフィル 20mg 20錠",
    vendorId: "vendor-lifedirect",
    type: "price_down",
    previousTotal: 4350,
    currentTotal: 4290,
    diffPercent: -1.38,
    notified: true
  },
  {
    id: "evt-002",
    changedAt: "2026-05-12 07:50",
    productSlug: "tretinoin-005-cream-20g",
    productName: "トレチノイン 0.05% 20g",
    vendorId: "vendor-medvault",
    type: "stock_changed",
    previousTotal: 1880,
    currentTotal: 1880,
    diffPercent: 0,
    notified: true
  },
  {
    id: "evt-003",
    changedAt: "2026-05-12 08:30",
    productSlug: "finasteride-1mg-30-tabs",
    productName: "フィナステリド 1mg 30錠",
    vendorId: "vendor-medvault",
    type: "price_down",
    previousTotal: 2690,
    currentTotal: 2610,
    diffPercent: -2.97,
    notified: false
  },
  {
    id: "evt-004",
    changedAt: "2026-05-12 08:12",
    productSlug: "hydroquinone-4-cream-20g",
    productName: "ハイドロキノン 4% 20g",
    vendorId: "vendor-lifedirect",
    type: "price_down",
    previousTotal: 2290,
    currentTotal: 2210,
    diffPercent: -3.49,
    notified: false
  }
];

const crawlJobs = [
  {
    id: "crawl-2026-05-12-01",
    vendorId: "vendor-lifedirect",
    runType: "daily-price-job",
    status: "completed",
    startedAt: "2026-05-12 08:00",
    finishedAt: "2026-05-12 08:19",
    requestedCount: 24,
    successCount: 24,
    failureCount: 0,
    engine: "Firecrawl scrape json"
  },
  {
    id: "crawl-2026-05-12-02",
    vendorId: "vendor-medvault",
    runType: "daily-price-job",
    status: "completed",
    startedAt: "2026-05-12 07:44",
    finishedAt: "2026-05-12 08:31",
    requestedCount: 24,
    successCount: 23,
    failureCount: 1,
    engine: "Firecrawl scrape json"
  },
  {
    id: "crawl-2026-05-12-03",
    vendorId: "vendor-zenpill",
    runType: "crawl",
    status: "running",
    startedAt: "2026-05-12 08:35",
    finishedAt: null,
    requestedCount: 60,
    successCount: 28,
    failureCount: 0,
    engine: "Firecrawl crawl v2"
  }
];

const matchingQueue = [
  {
    id: "mq-001",
    sourceName: "Tadalafil tablets 20mg pack of 20",
    suggestedProduct: "タダラフィル 20mg 20錠",
    vendorId: "vendor-zenpill",
    confidence: 91
  },
  {
    id: "mq-002",
    sourceName: "Dutasteride 0.5mg x 30",
    suggestedProduct: "デュタステリド 0.5mg 30カプセル",
    vendorId: "vendor-lifedirect",
    confidence: 88
  },
  {
    id: "mq-003",
    sourceName: "Hydroquinone cream 4% 20g",
    suggestedProduct: "ハイドロキノン 4% 20g",
    vendorId: "vendor-medvault",
    confidence: 83
  }
];

const categoryBySlug = new Map(categories.map((category) => [category.slug, category]));
const vendorById = new Map(vendors.map((vendor) => [vendor.id, vendor]));

function lowestOffer(product) {
  return [...product.offers].sort((left, right) => {
    const leftPrice = Number.isFinite(left.totalPrice) ? left.totalPrice : Number.POSITIVE_INFINITY;
    const rightPrice = Number.isFinite(right.totalPrice) ? right.totalPrice : Number.POSITIVE_INFINITY;

    if (leftPrice !== rightPrice) {
      return leftPrice - rightPrice;
    }

    return String(left.vendorId).localeCompare(String(right.vendorId), "ja");
  })[0];
}

function latestUpdate(product) {
  return [...product.offers]
    .map((offer) => offer.updatedAt)
    .sort()
    .reverse()[0];
}

function enrichProduct(product) {
  const category = categoryBySlug.get(product.categorySlug);
  const offers = product.offers.map((offer) => ({
    ...offer,
    vendor: vendorById.get(offer.vendorId)
  }));
  const enriched = {
    ...product,
    categoryLabel: category.label,
    categoryShortLabel: category.shortLabel,
    categoryDescription: category.description,
    imageUrl: resolveProductImageUrl({
      ...product,
      categoryLabel: category.label,
      categorySlug: category.slug
    }),
    offers
  };

  return {
    ...enriched,
    lowestOffer: lowestOffer(enriched),
    lowestTotalPrice: lowestOffer(enriched)?.totalPrice ?? null,
    latestUpdatedAt: latestUpdate(enriched)
  };
}

function compareProducts(left, right) {
  const leftCategory = categoryBySlug.get(left.categorySlug)?.sortOrder ?? 99;
  const rightCategory = categoryBySlug.get(right.categorySlug)?.sortOrder ?? 99;
  if (leftCategory !== rightCategory) {
    return leftCategory - rightCategory;
  }

  const leftPrice = Number.isFinite(left.lowestTotalPrice) ? left.lowestTotalPrice : Number.POSITIVE_INFINITY;
  const rightPrice = Number.isFinite(right.lowestTotalPrice) ? right.lowestTotalPrice : Number.POSITIVE_INFINITY;

  if (leftPrice !== rightPrice) {
    return leftPrice - rightPrice;
  }

  return left.name.localeCompare(right.name, "ja");
}

export function getVendor(id) {
  return vendorById.get(id);
}

export function getAllProducts() {
  return products.map(enrichProduct).sort(compareProducts);
}

export function getFeaturedProducts() {
  return [...getAllProducts()].sort((left, right) => {
    if (right.alertCount !== left.alertCount) {
      return right.alertCount - left.alertCount;
    }

    const leftPrice = Number.isFinite(left.lowestTotalPrice) ? left.lowestTotalPrice : Number.POSITIVE_INFINITY;
    const rightPrice = Number.isFinite(right.lowestTotalPrice) ? right.lowestTotalPrice : Number.POSITIVE_INFINITY;
    return leftPrice - rightPrice;
  });
}

export function getProductBySlug(slug) {
  return getAllProducts().find((product) => product.slug === slug) || null;
}

export function getRelatedProducts(slug) {
  const target = getProductBySlug(slug);
  if (!target) {
    return [];
  }

  return getAllProducts()
    .filter((product) => product.categorySlug === target.categorySlug && product.slug !== slug)
    .sort((left, right) => {
      const leftSameGeneric = left.genericName === target.genericName ? 0 : 1;
      const rightSameGeneric = right.genericName === target.genericName ? 0 : 1;
      if (leftSameGeneric !== rightSameGeneric) {
        return leftSameGeneric - rightSameGeneric;
      }

      const leftPrice = Number.isFinite(left.lowestTotalPrice) ? left.lowestTotalPrice : Number.POSITIVE_INFINITY;
      const rightPrice = Number.isFinite(right.lowestTotalPrice) ? right.lowestTotalPrice : Number.POSITIVE_INFINITY;
      return leftPrice - rightPrice;
    })
    .slice(0, 4);
}

export function getCategories() {
  return categories
    .map((category) => {
      const categoryProducts = getAllProducts().filter((product) => product.categorySlug === category.slug);
      return {
        ...category,
        productCount: categoryProducts.length,
        lowestPrice: categoryProducts.length ? categoryProducts[0].lowestTotalPrice : null
      };
    })
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

export function getCategoryBySlug(slug) {
  return getCategories().find((category) => category.slug === slug) || null;
}

export function getProductsByCategorySlug(slug) {
  return getAllProducts().filter((product) => product.categorySlug === slug);
}

export function getCategoryGroups(query = "", categorySlug = "") {
  const results = searchProducts(query, categorySlug);
  return getCategories()
    .map((category) => ({
      category,
      products: results.filter((product) => product.categorySlug === category.slug)
    }))
    .filter((group) => group.products.length > 0);
}

export function searchProducts(query = "", categorySlug = "") {
  const normalizedQuery = query.trim().toLowerCase();
  return getAllProducts().filter((product) => {
    const matchesCategory = categorySlug ? product.categorySlug === categorySlug : true;
    if (!matchesCategory) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      product.name,
      product.genericName,
      product.brandName,
      product.slug,
      product.categoryLabel,
      product.categoryShortLabel,
      product.strength
    ].join(" ").toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function getHomeSummary() {
  const allProducts = getAllProducts();
  const lowestTotals = allProducts
    .map((product) => product.lowestTotalPrice)
    .filter((value) => Number.isFinite(value));
  return {
    trackedProducts: allProducts.length,
    activeVendors: vendors.length,
    trackedOffers: allProducts.reduce((sum, product) => sum + product.offers.length, 0),
    averageLowestPrice: lowestTotals.length
      ? Math.round(lowestTotals.reduce((sum, value) => sum + value, 0) / lowestTotals.length)
      : null,
    totalAlerts: allProducts.reduce((sum, product) => sum + product.alertCount, 0),
    categories: getCategories().length
  };
}

export function getAdminSummary() {
  const allProducts = getAllProducts();
  return {
    products: allProducts.length,
    vendors: vendors.length,
    completedJobs: crawlJobs.filter((job) => job.status === "completed").length,
    runningJobs: crawlJobs.filter((job) => job.status === "running").length,
    pendingMatches: matchingQueue.length,
    priceEvents: priceEvents.length,
    complianceQueue: 4
  };
}

export function getPriceEvents() {
  return priceEvents.map((event) => ({
    ...event,
    vendor: getVendor(event.vendorId),
    product: getProductBySlug(event.productSlug)
  }));
}

export function getCrawlJobs() {
  return crawlJobs.map((job) => ({
    ...job,
    vendor: getVendor(job.vendorId)
  }));
}

export function getCrawlJobById(id) {
  return getCrawlJobs().find((job) => job.id === id) || null;
}

export function getCrawlJobItems(id) {
  const job = getCrawlJobById(id);
  if (!job) {
    return [];
  }

  const vendorProducts = getAllProducts()
    .flatMap((product) => product.offers.map((offer) => ({
      product,
      offer
    })))
    .filter((entry) => entry.offer.vendorId === job.vendorId)
    .slice(0, 3);

  return vendorProducts.map((entry, index) => {
    const isFailed = index === vendorProducts.length - 1 && job.failureCount > 0;

    return {
      id: `${job.id}-item-${index + 1}`,
      sourceUrl: entry.offer.sourceUrl,
      status: isFailed ? "failed" : "completed",
      httpStatus: isFailed ? 500 : 200,
      errorCode: isFailed ? "SCRAPE_FAILED" : null,
      errorMessage: isFailed ? "価格セレクタの抽出に失敗しました。" : null,
      productSlug: entry.product.slug,
      productName: entry.product.name,
      sourceProductName: entry.product.name,
      engine: job.engine,
      finishedAt: entry.offer.updatedAt
    };
  });
}

export function getMatchingQueue() {
  return matchingQueue.map((item) => ({
    ...item,
    vendor: getVendor(item.vendorId)
  }));
}

export function getSiteSnapshot() {
  return {
    updatedAt: "2026-05-12 08:40 JST",
    categories: getCategories(),
    vendors,
    products: getAllProducts(),
    priceEvents: getPriceEvents(),
    crawlJobs: getCrawlJobs(),
    matchingQueue: getMatchingQueue()
  };
}
