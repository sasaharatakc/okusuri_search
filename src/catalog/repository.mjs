import { getCategories as getFallbackCategories } from "../preview/mock-data.mjs";
import { getCategoryBySlug as getFallbackCategoryBySlug } from "../preview/mock-data.mjs";
import { getFeaturedProducts as getFallbackFeaturedProducts } from "../preview/mock-data.mjs";
import { getProductBySlug as getFallbackProductBySlug } from "../preview/mock-data.mjs";
import { getProductsByCategorySlug as getFallbackProductsByCategorySlug } from "../preview/mock-data.mjs";
import { getRelatedProducts as getFallbackRelatedProducts } from "../preview/mock-data.mjs";
import { searchProducts as searchFallbackProducts } from "../preview/mock-data.mjs";
import { resolveProductImageUrl } from "./media.mjs";
import { parseUnitCountFromPackageSize } from "../pricing/package-offers.mjs";
import { isConnectionError, isDatabaseConfigured, query } from "../lib/db.mjs";

const LATEST_OBSERVATIONS_CTE = `
  WITH latest_observations AS (
    SELECT DISTINCT ON (po.vendor_listing_id)
      po.id,
      po.product_id,
      po.vendor_id,
      po.vendor_listing_id,
      po.observed_at,
      po.item_price,
      po.shipping_price,
      po.total_price,
      po.stock_status,
      po.dispatch_eta_text,
      po.package_size_text,
      po.extracted_payload,
      po.source_updated_text,
      vl.source_url,
      vl.vendor_sku,
      vl.source_product_name,
      v.slug AS vendor_slug,
      v.display_name AS vendor_name,
      v.homepage_url,
      v.country_code,
      v.shipping_policy_text
    FROM price_observations po
    JOIN vendor_listings vl ON vl.id = po.vendor_listing_id
    JOIN vendors v ON v.id = po.vendor_id
    WHERE vl.is_active = TRUE
    ORDER BY po.vendor_listing_id, po.observed_at DESC
  )
`;

function toNumber(value) {
  return value === null || value === undefined ? null : Number(value);
}

function toIso(value) {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function roundUnitPrice(value) {
  return Math.round(value * 10) / 10;
}

function deriveVariantGroupKey({ brandName, genericName, name }) {
  const brandSource = String(brandName || "")
    .replace(/\s*\d+(?:\.\d+)?\s*(?:mg|g|%|錠|カプセル).*/i, "")
    .replace(/\s*系\s*$/u, "")
    .trim();

  if (brandSource) {
    return brandSource.toLowerCase();
  }

  const genericSource = String(genericName || name || "").trim();
  return genericSource ? genericSource.toLowerCase() : null;
}

function deriveOfferMetrics({ extractedPayload = {}, itemPrice, totalPrice, packageSizeText }) {
  const selectedPackageOffer = extractedPayload.selectedPackageOffer || null;
  const bestPackageOffer = extractedPayload.bestPackageOffer || null;
  const packageOffers = Array.isArray(extractedPayload.packageOffers)
    ? extractedPayload.packageOffers
    : [];
  const parsedPackage = parseUnitCountFromPackageSize(packageSizeText);
  const unitCount = selectedPackageOffer?.unitCount ?? parsedPackage?.count ?? bestPackageOffer?.unitCount ?? null;
  const unitLabel = selectedPackageOffer?.unitLabel ?? parsedPackage?.label ?? bestPackageOffer?.unitLabel ?? null;
  const effectivePrice = totalPrice ?? itemPrice ?? null;
  const unitPrice = unitCount && effectivePrice !== null && effectivePrice !== undefined
    ? roundUnitPrice(Number(effectivePrice) / unitCount)
    : selectedPackageOffer?.pricePerUnit ?? bestPackageOffer?.pricePerUnit ?? null;

  return {
    packageOffers,
    selectedPackageOffer,
    bestPackageOffer,
    unitCount,
    unitLabel,
    unitPrice
  };
}

function mapFallbackCategory(category) {
  return {
    id: category.slug,
    slug: category.slug,
    label: category.label,
    shortLabel: category.shortLabel,
    description: category.description,
    productCount: category.productCount,
    lowestPrice: category.lowestPrice
  };
}

function mapFallbackListProduct(product) {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    genericName: product.genericName,
    brandName: product.brandName,
    summaryText: product.summary,
    warningText: product.warning,
    dosageForm: product.dosageForm,
    categorySlug: product.categorySlug,
    categoryLabel: product.categoryLabel,
    categoryShortLabel: product.categoryShortLabel,
    categoryDescription: product.categoryDescription,
    strengthText: product.strength,
    packageSizeText: product.packageSize,
    shopCount: product.offers.length,
    lowestTotalPrice: product.lowestTotalPrice,
    latestObservedAt: product.latestUpdatedAt,
    imageUrl: resolveProductImageUrl(product),
    variantGroupKey: deriveVariantGroupKey(product)
  };
}

function mapFallbackOffer(offer, packageSizeText) {
  const rawSourceUrl = offer.sourceUrl || offer.vendor?.homepageUrl || null;
  const sourceUrl = rawSourceUrl?.includes("example.com")
    ? (offer.vendor?.homepageUrl || rawSourceUrl)
    : rawSourceUrl;
  const effectivePackageSizeText = offer.listedPackageText || packageSizeText;

  return {
    vendorSlug: offer.vendorSlugOverride || offer.vendor.slug,
    vendorName: offer.vendorNameOverride || offer.vendor.name,
    vendorCountry: offer.vendor.country,
    shippingPolicyText: offer.vendor.shippingPolicy,
    vendorHomepageUrl: offer.vendor.homepageUrl || null,
    sourceUrl,
    hasExactSourceUrl: Boolean(sourceUrl) && !String(sourceUrl).includes("example.com"),
    vendorSku: null,
    sourceProductName: offer.sourceProductName || offer.vendor.name,
    itemPrice: offer.itemPrice,
    shippingPrice: offer.shippingPrice,
    totalPrice: offer.totalPrice,
    stockStatus: offer.stockStatus,
    dispatchEta: offer.eta,
    latestObservedAt: offer.updatedAt,
    sourceUpdatedText: offer.updatedAt,
    badges: offer.badges || [],
    listedStrengthText: offer.listedStrengthText || null,
    listedPackageText: offer.listedPackageText || null,
    comparisonStatus: offer.comparisonStatus || (offer.totalPrice === null ? "価格確認待ち" : "比較対象"),
    comparisonNote: offer.comparisonNote || null,
    ...deriveOfferMetrics({
      extractedPayload: {},
      itemPrice: offer.itemPrice,
      totalPrice: offer.totalPrice,
      packageSizeText: effectivePackageSizeText
    })
  };
}

function mapFallbackHistoryEntry(entry) {
  return {
    label: entry.date,
    total: entry.total
  };
}

function mapDbProductRow(row) {
  const product = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    genericName: row.generic_name,
    brandName: row.brand_name,
    summaryText: row.summary_text,
    warningText: row.warning_text,
    dosageForm: row.dosage_form,
    categorySlug: row.category_slug,
    categoryLabel: row.category_label,
    categoryShortLabel: row.category_short_label,
    categoryDescription: row.category_description,
    strengthText: row.strength_text,
    packageSizeText: row.package_size_text,
    shopCount: row.shop_count,
    lowestTotalPrice: toNumber(row.lowest_total_price),
    latestObservedAt: toIso(row.latest_observed_at),
    primaryImageUrl: row.primary_image_url
  };

  return {
    ...product,
    imageUrl: resolveProductImageUrl(product),
    variantGroupKey: deriveVariantGroupKey(product)
  };
}

function mapDbOfferRow(row) {
  const extractedPayload = row.extracted_payload || {};
  const badges = Array.isArray(extractedPayload.badges)
    ? extractedPayload.badges.filter((value) => typeof value === "string" && value.trim())
    : [];
  const metrics = deriveOfferMetrics({
    extractedPayload,
    itemPrice: toNumber(row.item_price),
    totalPrice: toNumber(row.total_price),
    packageSizeText: row.package_size_text
  });

  return {
    vendorSlug: row.vendor_slug,
    vendorName: row.vendor_name,
    vendorCountry: row.country_code,
    shippingPolicyText: row.shipping_policy_text,
    sourceUrl: row.source_url,
    vendorHomepageUrl: row.homepage_url || null,
    hasExactSourceUrl: Boolean(row.source_url),
    vendorSku: row.vendor_sku,
    sourceProductName: row.source_product_name,
    itemPrice: toNumber(row.item_price),
    shippingPrice: toNumber(row.shipping_price),
    totalPrice: toNumber(row.total_price),
    stockStatus: row.stock_status,
    dispatchEta: row.dispatch_eta_text,
    latestObservedAt: toIso(row.observed_at),
    sourceUpdatedText: row.source_updated_text,
    badges,
    listedStrengthText: extractedPayload.listedStrengthText || null,
    listedPackageText: extractedPayload.listedPackageText || row.package_size_text || null,
    comparisonStatus: extractedPayload.comparisonStatus || (row.total_price === null ? "価格確認待ち" : "比較対象"),
    comparisonNote: extractedPayload.comparisonNote || null,
    ...metrics
  };
}

function categoriesFallbackPayload() {
  return getFallbackCategories().map(mapFallbackCategory);
}

function categoryProductsFallbackPayload(slug) {
  return getFallbackProductsByCategorySlug(slug).map(mapFallbackListProduct);
}

function searchProductsFallbackPayload(queryText, categorySlug) {
  return searchFallbackProducts(queryText, categorySlug).map(mapFallbackListProduct);
}

function productPageFallbackPayload(slug) {
  const product = getFallbackProductBySlug(slug);
  if (!product) {
    return null;
  }

  const offers = [...product.offers]
    .map((offer) => mapFallbackOffer(offer, product.packageSize))
    .sort((left, right) => left.totalPrice - right.totalPrice);

  return {
    product: {
      ...mapFallbackListProduct(product),
      offers,
      lowestOffer: offers[0] || null,
      priceHistory: (product.priceHistory || []).map(mapFallbackHistoryEntry)
    },
    relatedProducts: getFallbackRelatedProducts(slug).map(mapFallbackListProduct)
  };
}

async function listCategoriesFromDb() {
  const result = await query(
    `
      ${LATEST_OBSERVATIONS_CTE}
      SELECT
        c.id::text AS id,
        c.slug,
        c.short_label,
        c.name AS label,
        c.description_text AS description,
        COUNT(DISTINCT p.id)::int AS product_count,
        MIN(lo.total_price) AS lowest_price
      FROM product_categories c
      LEFT JOIN product_category_links pcl ON pcl.category_id = c.id
      LEFT JOIN products p ON p.id = pcl.product_id AND p.is_active = TRUE
      LEFT JOIN latest_observations lo ON lo.product_id = p.id
      GROUP BY c.id, c.slug, c.short_label, c.name, c.description_text, c.sort_order
      ORDER BY c.sort_order ASC, c.name ASC
    `
  );

  return result.rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    label: row.label,
    shortLabel: row.short_label,
    description: row.description,
    productCount: row.product_count,
    lowestPrice: toNumber(row.lowest_price)
  }));
}

async function getCategoryFromDb(slug) {
  const result = await query(
    `
      ${LATEST_OBSERVATIONS_CTE}
      SELECT
        c.id::text AS id,
        c.slug,
        c.short_label,
        c.name AS label,
        c.description_text AS description,
        COUNT(DISTINCT p.id)::int AS product_count,
        MIN(lo.total_price) AS lowest_price
      FROM product_categories c
      LEFT JOIN product_category_links pcl ON pcl.category_id = c.id
      LEFT JOIN products p ON p.id = pcl.product_id AND p.is_active = TRUE
      LEFT JOIN latest_observations lo ON lo.product_id = p.id
      WHERE c.slug = $1
      GROUP BY c.id, c.slug, c.short_label, c.name, c.description_text
    `,
    [slug]
  );

  if (!result.rowCount) {
    return null;
  }

  const row = result.rows[0];
  return {
    id: row.id,
    slug: row.slug,
    label: row.label,
    shortLabel: row.short_label,
    description: row.description,
    productCount: row.product_count,
    lowestPrice: toNumber(row.lowest_price)
  };
}

async function listProductsFromDb({ categorySlug = "", queryText = "", excludeSlug = "" } = {}) {
  const where = ["p.is_active = TRUE"];
  const params = [];

  if (categorySlug) {
    params.push(categorySlug);
    where.push(`c.slug = $${params.length}`);
  }

  if (excludeSlug) {
    params.push(excludeSlug);
    where.push(`p.slug <> $${params.length}`);
  }

  if (queryText.trim()) {
    params.push(`%${queryText.trim()}%`);
    where.push(`
      (
        p.display_name ILIKE $${params.length}
        OR p.generic_name ILIKE $${params.length}
        OR COALESCE(p.brand_name, '') ILIKE $${params.length}
        OR p.slug ILIKE $${params.length}
        OR COALESCE(p.strength_text, '') ILIKE $${params.length}
        OR COALESCE(p.package_size_text, '') ILIKE $${params.length}
        OR c.name ILIKE $${params.length}
        OR EXISTS (
          SELECT 1
          FROM product_aliases pa
          WHERE pa.product_id = p.id
            AND pa.alias_text ILIKE $${params.length}
        )
      )
    `);
  }

  const result = await query(
    `
      ${LATEST_OBSERVATIONS_CTE}
      SELECT
        p.id::text AS id,
        p.slug,
        p.display_name AS name,
        p.generic_name,
        p.brand_name,
        p.summary_text,
        p.warning_text,
        p.dosage_form,
        p.strength_text,
        p.package_size_text,
        p.primary_image_url,
        c.slug AS category_slug,
        c.name AS category_label,
        c.short_label AS category_short_label,
        c.description_text AS category_description,
        COUNT(lo.vendor_listing_id)::int AS shop_count,
        MIN(lo.total_price) AS lowest_total_price,
        MAX(lo.observed_at) AS latest_observed_at
      FROM products p
      JOIN product_category_links pcl ON pcl.product_id = p.id
      JOIN product_categories c ON c.id = pcl.category_id
      LEFT JOIN latest_observations lo ON lo.product_id = p.id
      WHERE ${where.join(" AND ")}
      GROUP BY
        p.id,
        p.slug,
        p.display_name,
        p.generic_name,
        p.brand_name,
        p.summary_text,
        p.warning_text,
        p.dosage_form,
        p.strength_text,
        p.package_size_text,
        p.primary_image_url,
        c.slug,
        c.name,
        c.short_label,
        c.description_text,
        c.sort_order
      ORDER BY c.sort_order ASC, MIN(lo.total_price) NULLS LAST, p.display_name ASC
    `,
    params
  );

  return result.rows.map(mapDbProductRow);
}

async function getProductCoreFromDb(slug) {
  const result = await query(
    `
      ${LATEST_OBSERVATIONS_CTE}
      SELECT
        p.id::text AS id,
        p.slug,
        p.display_name AS name,
        p.generic_name,
        p.brand_name,
        p.summary_text,
        p.warning_text,
        p.dosage_form,
        p.strength_text,
        p.package_size_text,
        p.primary_image_url,
        c.slug AS category_slug,
        c.name AS category_label,
        c.short_label AS category_short_label,
        c.description_text AS category_description,
        COUNT(lo.vendor_listing_id)::int AS shop_count,
        MIN(lo.total_price) AS lowest_total_price,
        MAX(lo.observed_at) AS latest_observed_at
      FROM products p
      JOIN product_category_links pcl ON pcl.product_id = p.id
      JOIN product_categories c ON c.id = pcl.category_id
      LEFT JOIN latest_observations lo ON lo.product_id = p.id
      WHERE p.slug = $1
        AND p.is_active = TRUE
      GROUP BY
        p.id,
        p.slug,
        p.display_name,
        p.generic_name,
        p.brand_name,
        p.summary_text,
        p.warning_text,
        p.dosage_form,
        p.strength_text,
        p.package_size_text,
        p.primary_image_url,
        c.slug,
        c.name,
        c.short_label,
        c.description_text
    `,
    [slug]
  );

  if (!result.rowCount) {
    return null;
  }

  return mapDbProductRow(result.rows[0]);
}

async function listProductOffersFromDb(slug) {
  const result = await query(
    `
      ${LATEST_OBSERVATIONS_CTE}
      SELECT
        lo.vendor_slug,
        lo.vendor_name,
        lo.country_code,
        lo.shipping_policy_text,
        lo.homepage_url,
        lo.package_size_text,
        lo.source_url,
        lo.vendor_sku,
        lo.source_product_name,
        lo.item_price,
        lo.shipping_price,
        lo.total_price,
        lo.stock_status,
        lo.dispatch_eta_text,
        lo.observed_at,
        lo.source_updated_text,
        lo.extracted_payload
      FROM latest_observations lo
      JOIN products p ON p.id = lo.product_id
      WHERE p.slug = $1
      ORDER BY lo.total_price ASC NULLS LAST, lo.observed_at DESC
    `,
    [slug]
  );

  return result.rows.map(mapDbOfferRow);
}

async function listProductHistoryFromDb(slug) {
  const result = await query(
    `
      SELECT
        TO_CHAR(history.local_day, 'MM-DD') AS label,
        MIN(history.total_price) AS lowest_total_price
      FROM (
        SELECT
          date_trunc('day', po.observed_at AT TIME ZONE 'Asia/Tokyo') AS local_day,
          po.total_price
        FROM price_observations po
        JOIN products p ON p.id = po.product_id
        WHERE p.slug = $1
      ) history
      GROUP BY history.local_day
      ORDER BY history.local_day ASC
    `,
    [slug]
  );

  return result.rows.slice(-14).map((row) => ({
    label: row.label,
    total: toNumber(row.lowest_total_price)
  }));
}

async function getDbProductPagePayload(slug) {
  const product = await getProductCoreFromDb(slug);
  if (!product) {
    return null;
  }

  const [offers, priceHistory, relatedProducts] = await Promise.all([
    listProductOffersFromDb(slug),
    listProductHistoryFromDb(slug),
    listProductsFromDb({
      categorySlug: product.categorySlug,
      excludeSlug: slug
    })
  ]);

  return {
    product: {
      ...product,
      offers,
      lowestOffer: offers[0] || null,
      priceHistory
    },
    relatedProducts: relatedProducts.slice(0, 4)
  };
}

async function withFallback(work, fallback) {
  if (!isDatabaseConfigured()) {
    return {
      data: await fallback(),
      dataSource: "fallback"
    };
  }

  try {
    return {
      data: await work(),
      dataSource: "database"
    };
  } catch (error) {
    if (!isConnectionError(error)) {
      throw error;
    }

    return {
      data: await fallback(),
      dataSource: "fallback"
    };
  }
}

export async function getCatalogHomeData() {
  const categoriesResult = await withFallback(listCategoriesFromDb, async () => categoriesFallbackPayload());

  const sections = [];
  for (const category of categoriesResult.data) {
    const productsResult = await withFallback(
      () => listProductsFromDb({ categorySlug: category.slug }),
      async () => categoryProductsFallbackPayload(category.slug)
    );

    sections.push({
      category,
      products: productsResult.data
    });
  }

  return {
    categories: categoriesResult.data,
    featuredProducts: getFallbackFeaturedProducts().slice(0, 6).map(mapFallbackListProduct),
    dataSource: categoriesResult.dataSource,
    sections
  };
}

export async function getCategoryPageData(slug) {
  const categoryResult = await withFallback(
    () => getCategoryFromDb(slug),
    async () => {
      const fallbackCategory = getFallbackCategoryBySlug(slug);
      return fallbackCategory ? mapFallbackCategory(fallbackCategory) : null;
    }
  );

  if (!categoryResult.data) {
    return null;
  }

  const productsResult = await withFallback(
    () => listProductsFromDb({ categorySlug: slug }),
    async () => categoryProductsFallbackPayload(slug)
  );

  return {
    category: categoryResult.data,
    products: productsResult.data,
    dataSource: categoryResult.dataSource
  };
}

export async function getCategoriesIndex() {
  const result = await withFallback(listCategoriesFromDb, async () => categoriesFallbackPayload());
  return {
    categories: result.data,
    dataSource: result.dataSource
  };
}

export async function getSearchPageData(queryText = "", categorySlug = "") {
  const categoriesResult = await withFallback(listCategoriesFromDb, async () => categoriesFallbackPayload());
  const productsResult = await withFallback(
    () => listProductsFromDb({ categorySlug, queryText }),
    async () => searchProductsFallbackPayload(queryText, categorySlug)
  );

  const groups = categoriesResult.data
    .map((category) => ({
      category,
      products: productsResult.data.filter((product) => product.categorySlug === category.slug)
    }))
    .filter((group) => group.products.length > 0);

  return {
    queryText,
    categorySlug,
    activeCategory: categorySlug ? categoriesResult.data.find((category) => category.slug === categorySlug) || null : null,
    total: productsResult.data.length,
    categories: categoriesResult.data,
    groups,
    products: productsResult.data,
    dataSource: productsResult.dataSource
  };
}

export async function getProductsApiPayload({ queryText = "", categorySlug = "" } = {}) {
  const result = await withFallback(
    () => listProductsFromDb({ categorySlug, queryText }),
    async () => searchProductsFallbackPayload(queryText, categorySlug)
  );

  return {
    count: result.data.length,
    products: result.data,
    dataSource: result.dataSource
  };
}

export async function getProductPageData(slug) {
  const result = await withFallback(
    () => getDbProductPagePayload(slug),
    async () => productPageFallbackPayload(slug)
  );

  if (!result.data) {
    return null;
  }

  return {
    ...result.data,
    dataSource: result.dataSource
  };
}

export async function getProductHistoryPageData(slug) {
  const pageData = await getProductPageData(slug);
  if (!pageData) {
    return null;
  }

  return {
    product: pageData.product,
    priceHistory: pageData.product.priceHistory,
    dataSource: pageData.dataSource
  };
}
