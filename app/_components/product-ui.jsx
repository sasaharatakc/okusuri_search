import Link from "next/link";
import {
  ProductThumb,
  formatCurrency,
  formatObservedAt,
  formatUnitPrice
} from "@/app/_components/catalog-ui.jsx";

export function PriceHistoryChart({ history }) {
  if (!history?.length) {
    return <div className="empty-chart">価格履歴はまだ蓄積されていません。販売元リンクから最新価格を確認してください。</div>;
  }

  const max = Math.max(...history.map((entry) => entry.total), 1);

  return (
    <div className="chart">
      {history.map((entry) => {
        const height = Math.max(24, Math.round((entry.total / max) * 180));
        return (
          <div className="bar" key={`${entry.label}-${entry.total}`}>
            <div className="bar-value">{formatCurrency(entry.total)}</div>
            <div className="bar-shape" style={{ height }} />
            <div className="bar-label">{entry.label}</div>
          </div>
        );
      })}
    </div>
  );
}

export function ProductHero({ product }) {
  const hasVerifiedLowestPrice = Number.isFinite(product.lowestOffer?.totalPrice);

  return (
    <section className="product-hero-card">
      <div className="product-hero-media">
        <ProductThumb product={product} size="large" />
      </div>
      <div className="product-overview">
        <div className="section-eyebrow">{product.categoryLabel}</div>
        <h1>{product.name}</h1>
        <p>{product.summaryText || "販売条件と送料込み総額を中心に比較できる商品ページです。"}</p>
        <div className="spec-row">
          <span>{product.genericName}</span>
          {product.brandName ? <span>{product.brandName}</span> : null}
          {product.strengthText ? <span>{product.strengthText}</span> : null}
          {product.packageSizeText ? <span>{product.packageSizeText}</span> : null}
          <span>{product.shopCount}店比較</span>
        </div>
      </div>
      <aside className="price-focus">
        <div className="price-label">参考最安価格</div>
        <div className="price-amount">{formatCurrency(product.lowestOffer?.totalPrice)}</div>
        {product.lowestOffer && hasVerifiedLowestPrice ? (
          <div className="price-note">
            {product.lowestOffer.vendorName} / 本体 {formatCurrency(product.lowestOffer.itemPrice)} / 送料 {formatCurrency(product.lowestOffer.shippingPrice)} / 送料込み単価 {formatUnitPrice(product.lowestOffer.unitPrice, product.lowestOffer.unitLabel)}
          </div>
        ) : (
          <div className="price-note">
            このページは 3 サイトの実商品ページ比較を優先しています。未検証の価格は表示せず、規格と遷移先を先に確認できるようにしています。
          </div>
        )}
        {hasVerifiedLowestPrice && product.lowestOffer?.bestPackageOffer?.label ? (
          <div className="price-update">まとめ買い最安セット: {product.lowestOffer.bestPackageOffer.label}</div>
        ) : null}
        <div className="price-update">最終更新: {formatObservedAt(product.latestObservedAt)}</div>
      </aside>
    </section>
  );
}

export function ComparisonQuickLinks({ offers }) {
  return (
    <section className="source-jump-card">
      <div className="catalog-header">
        <div>
          <div className="section-eyebrow">比較対象サイト</div>
          <h2>3サイトへ直接ジャンプ</h2>
          <p>販売元ごとの規格差を見ながら、比較行と実商品ページへすぐ移動できます。</p>
        </div>
      </div>
      <div className="source-jump-grid">
        {offers.map((offer) => (
          <div className="source-jump-item" key={`${offer.vendorSlug}-${offer.sourceUrl}`}>
            <strong>{offer.vendorName}</strong>
            <div className="row-sub">{offer.sourceProductName || "商品名未取得"}</div>
            <div className="badge-row">
              {offer.listedStrengthText ? <span className="tiny-badge">{offer.listedStrengthText}</span> : null}
              {offer.listedPackageText ? <span className="tiny-badge">{offer.listedPackageText}</span> : null}
              {offer.comparisonStatus ? <span className="tiny-badge">{offer.comparisonStatus}</span> : null}
            </div>
            <div className="action-links">
              <a className="text-link" href={`#offer-${offer.vendorSlug}`}>比較表へ</a>
              <a className="text-link" href={offer.sourceUrl} rel="noreferrer" target="_blank">
                {offer.hasExactSourceUrl ? "商品ページを開く" : "販売元トップを開く"}
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProductTabs({ product, active = "detail" }) {
  return (
    <div className="tab-row">
      <Link className={`tab-link ${active === "detail" ? "is-active" : ""}`} href={`/products/${product.slug}`}>価格比較</Link>
      <Link className={`tab-link ${active === "history" ? "is-active" : ""}`} href={`/products/${product.slug}/history`}>価格推移</Link>
      <Link className="tab-link" href={`/categories/${product.categorySlug}`}>カテゴリ一覧</Link>
    </div>
  );
}

export function StrengthVariantLinks({ currentProduct, products }) {
  if (!products?.length) {
    return null;
  }

  return (
    <section className="source-jump-card">
      <div className="catalog-header">
        <div>
          <div className="section-eyebrow">規格切替</div>
          <h2>{currentProduct.genericName} の規格別比較ページ</h2>
          <p>50mg と 100mg を別ページで分け、各規格を扱う業者だけを掲載しています。</p>
        </div>
      </div>
      <div className="source-jump-grid">
        {[currentProduct, ...products].map((product) => (
          <div className="source-jump-item" key={product.slug}>
            <strong>{product.name}</strong>
            <div className="row-sub">
              {[product.strengthText, product.packageSizeText].filter(Boolean).join(" / ")}
            </div>
            <div className="row-sub">
              {Number.isFinite(product.lowestTotalPrice)
                ? `参考最安 ${formatCurrency(product.lowestTotalPrice)}`
                : "価格確認待ち"}
            </div>
            <div className="action-links">
              <Link className="text-link" href={`/products/${product.slug}`}>
                {product.slug === currentProduct.slug ? "この規格を表示中" : "この規格を見る"}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function OfferComparisonTable({ offers }) {
  return (
    <div className="table-card">
      <table className="catalog-table">
        <thead>
          <tr>
            <th>販売元</th>
            <th>掲載商品 / 規格</th>
            <th>本体価格</th>
            <th>送料</th>
            <th>総額</th>
            <th>単価</th>
            <th>状態</th>
            <th>最終更新</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {offers.map((offer, index) => (
            <tr className={index === 0 && Number.isFinite(offer.totalPrice) ? "is-best" : ""} id={`offer-${offer.vendorSlug}`} key={`${offer.vendorSlug}-${offer.sourceUrl}`}>
              <td>
                <a className="shop-link" href={offer.sourceUrl} rel="noreferrer" target="_blank">{offer.vendorName}</a>
                <div className="row-sub">{offer.vendorCountry || "国外"} / {offer.shippingPolicyText || "送料条件未取得"}</div>
                {offer.badges?.length ? (
                  <div className="badge-row">
                    {offer.badges.map((badge) => <span className="tiny-badge" key={badge}>{badge}</span>)}
                  </div>
                ) : null}
              </td>
              <td>
                <strong>{offer.sourceProductName || "商品名未取得"}</strong>
                <div className="row-sub">
                  {[offer.listedStrengthText, offer.listedPackageText].filter(Boolean).join(" / ") || "規格確認中"}
                </div>
              </td>
              <td>{formatCurrency(offer.itemPrice)}</td>
              <td>{formatCurrency(offer.shippingPrice)}</td>
              <td className="price-col"><strong>{formatCurrency(offer.totalPrice)}</strong></td>
              <td>
                {formatUnitPrice(offer.unitPrice, offer.unitLabel)}
                {offer.bestPackageOffer?.label && offer.packageOffers?.length > 1 ? (
                  <div className="row-sub">まとめ買い最安セット: {offer.bestPackageOffer.label}</div>
                ) : null}
              </td>
              <td>
                <strong>{offer.comparisonStatus || offer.stockStatus || "未取得"}</strong>
                <div className="row-sub">{offer.comparisonNote || offer.dispatchEta || "販売元ページで要確認"}</div>
              </td>
              <td>{formatObservedAt(offer.latestObservedAt)}</td>
              <td>
                <div className="action-links action-links-vertical">
                  <a className="text-link" href={offer.sourceUrl} rel="noreferrer" target="_blank">
                    {offer.hasExactSourceUrl ? "商品ページ" : "販売元トップ"}
                  </a>
                  <a className="text-link" href={`#offer-${offer.vendorSlug}`}>この行へ戻る</a>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProductNotes({ product }) {
  return (
    <div className="note-box">
      <h3>比較条件</h3>
      <ul>
        <li>表示価格は送料込み総額を基準に並べています。</li>
        <li>単価は本体価格ではなく、送料込み総額を内容量で割って計算しています。</li>
        {product.strengthText?.includes("混在") ? (
          <li>このページは規格が混在しているため、まず各販売元の規格表示を確認してから比較してください。</li>
        ) : null}
        <li>価格・在庫・配送条件は変動するため、購入前に販売元ページで最終確認が必要です。</li>
        <li>{product.warningText || "服用の可否や継続利用の判断は医療専門家へ確認が必要です。"}</li>
      </ul>
    </div>
  );
}

export function RelatedProductsTable({ products }) {
  return (
    <div className="table-card">
      <table className="catalog-table compact">
        <thead>
          <tr>
            <th>商品</th>
            <th>参考最安価格</th>
            <th>比較店舗数</th>
            <th>最終更新</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.slug}>
              <td>
                <div className="product-cell">
                  <ProductThumb product={product} />
                  <div>
                    <Link className="product-link" href={`/products/${product.slug}`}>{product.name}</Link>
                    <div className="row-sub">{product.genericName}</div>
                  </div>
                </div>
              </td>
              <td className="price-col"><strong>{formatCurrency(product.lowestTotalPrice)}</strong></td>
              <td>{product.shopCount}店</td>
              <td>{formatObservedAt(product.latestObservedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
