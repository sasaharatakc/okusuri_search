function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function paletteForCategory(slug) {
  switch (slug) {
    case "ed":
      return {
        primary: "#1b5da8",
        secondary: "#f29a18",
        surface: "#f5f9ff"
      };
    case "aga":
      return {
        primary: "#18785a",
        secondary: "#eb9a1d",
        surface: "#f5fffb"
      };
    case "beauty":
      return {
        primary: "#9b4d2d",
        secondary: "#d98655",
        surface: "#fff9f5"
      };
    default:
      return {
        primary: "#455a73",
        secondary: "#d59a2c",
        surface: "#f6f8fb"
      };
  }
}

export function createProductPackshotDataUrl({
  name = "Product",
  genericName = "",
  categoryLabel = "Category",
  categorySlug = "",
  strengthText = "",
  packageSizeText = ""
} = {}) {
  const palette = paletteForCategory(categorySlug);
  const subtitle = [genericName || name, strengthText, packageSizeText].filter(Boolean).slice(0, 2).join(" / ");
  const footer = packageSizeText || categoryLabel;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 720 720" role="img" aria-label="${escapeXml(name)}">
      <defs>
        <linearGradient id="hero" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="${palette.surface}" />
          <stop offset="100%" stop-color="#ffffff" />
        </linearGradient>
      </defs>
      <rect width="720" height="720" rx="48" fill="url(#hero)" />
      <rect x="56" y="56" width="608" height="608" rx="36" fill="#ffffff" stroke="#d8dee8" stroke-width="8" />
      <rect x="56" y="56" width="608" height="110" rx="36" fill="${palette.primary}" />
      <rect x="92" y="110" width="120" height="20" rx="10" fill="#ffffff" opacity="0.92" />
      <text x="92" y="218" fill="${palette.primary}" font-size="42" font-family="'Hiragino Sans','Yu Gothic','Segoe UI',sans-serif" font-weight="700">${escapeXml(categoryLabel)}</text>
      <text x="92" y="288" fill="#1f2937" font-size="54" font-family="'Hiragino Sans','Yu Gothic','Segoe UI',sans-serif" font-weight="700">${escapeXml(name)}</text>
      <text x="92" y="354" fill="#556274" font-size="28" font-family="'Hiragino Sans','Yu Gothic','Segoe UI',sans-serif">${escapeXml(subtitle)}</text>
      <rect x="92" y="424" width="536" height="154" rx="22" fill="${palette.surface}" stroke="${palette.primary}" stroke-opacity="0.16" />
      <text x="122" y="482" fill="${palette.secondary}" font-size="22" font-family="'Hiragino Sans','Yu Gothic','Segoe UI',sans-serif" font-weight="700">SCRAPED PRODUCT IMAGE READY</text>
      <text x="122" y="528" fill="#1f2937" font-size="38" font-family="'Hiragino Sans','Yu Gothic','Segoe UI',sans-serif" font-weight="700">${escapeXml(genericName || name)}</text>
      <text x="122" y="566" fill="#556274" font-size="24" font-family="'Hiragino Sans','Yu Gothic','Segoe UI',sans-serif">${escapeXml(footer)}</text>
      <circle cx="578" cy="500" r="54" fill="${palette.secondary}" opacity="0.18" />
      <circle cx="578" cy="500" r="28" fill="${palette.secondary}" opacity="0.38" />
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function resolveProductImageUrl(product = {}) {
  const candidate = product.primaryImageUrl || product.primary_image_url || product.imageUrl || null;
  if (typeof candidate === "string" && candidate.trim()) {
    return candidate.trim();
  }

  return createProductPackshotDataUrl({
    name: product.name || product.display_name || "Product",
    genericName: product.genericName || product.generic_name || "",
    categoryLabel: product.categoryLabel || product.category_label || "Category",
    categorySlug: product.categorySlug || product.category_slug || "",
    strengthText: product.strengthText || product.strength_text || product.strength || "",
    packageSizeText: product.packageSizeText || product.package_size_text || product.packageSize || ""
  });
}
