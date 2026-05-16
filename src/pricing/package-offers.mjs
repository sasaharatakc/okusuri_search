const PRICE_RE = /(^|[^\d])(\d{1,3}(?:,\d{3})+|\d+)\s*円/g;
const UNIT_RE = /(^|[^\d])(\d{1,4})\s*(錠|tablet(?:s)?|tabs?|capsule(?:s)?|caps?|本)(?=\s|$|[()（）,，.。/])/gi;
const SET_RE = /(^|[^\d])(\d{1,3})\s*(箱|ボックス|セット|枚|個|袋|ボトル|bottle(?:s)?|box(?:es)?|boxs?|pack(?:s)?)(?=\s|$|[()（）,，.。/])/gi;
const EXTENDED_SET_RE = /(\d{1,3})\s*(箱|ボックス|セット|枚|個|袋|ボトル|bottle(?:s)?|box(?:es)?|boxs?|pack(?:s)?)/i;

function normalizeWhitespace(value) {
  return String(value || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decodeHtmlEntities(value) {
  return String(value || "")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&yen;|&#165;/gi, "円")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;/gi, "'");
}

function toInteger(value) {
  return Number(String(value || "").replace(/,/g, ""));
}

function roundToSingleDecimal(value) {
  return Math.round(value * 10) / 10;
}

function extractLastCurrencyAmount(value) {
  const matches = [...String(value || "").matchAll(/(\d{1,3}(?:,\d{3})+|\d+)\s*円/g)];
  if (!matches.length) {
    return null;
  }

  return toInteger(matches.at(-1)[1]);
}

function extractLastNumericAmount(value) {
  const matches = [...String(value || "").matchAll(/(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/g)];
  if (!matches.length) {
    return null;
  }

  return Number(matches.at(-1)[1].replace(/,/g, ""));
}

function normalizeUnitLabel(value) {
  const normalized = String(value || "").toLowerCase();

  if (normalized === "本") {
    return "本";
  }

  if (normalized.startsWith("cap")) {
    return "カプセル";
  }

  return "錠";
}

function collectMatches(regex, text, mapper) {
  regex.lastIndex = 0;
  const matches = [];
  let match = regex.exec(text);

  while (match) {
    matches.push(mapper(match));
    match = regex.exec(text);
  }

  return matches;
}

function findLineRange(text, index) {
  const start = text.lastIndexOf("\n", index) + 1;
  const nextBreak = text.indexOf("\n", index);
  const end = nextBreak === -1 ? text.length : nextBreak;

  return {
    start,
    end,
    text: text.slice(start, end).trim()
  };
}

function filterMatchesInRange(matches, start, end) {
  return matches.filter((entry) => entry.index >= start && entry.index <= end);
}

function findNearestMatch(matches, targetIndex, maxDistance) {
  let winner = null;

  for (const match of matches) {
    const distance = Math.abs(match.index - targetIndex);
    if (distance > maxDistance) {
      continue;
    }

    if (!winner || distance < winner.distance) {
      winner = {
        ...match,
        distance
      };
    }
  }

  return winner;
}

function buildFallbackPackageOffer({ itemPrice, packageSizeText }) {
  const parsedPackage = parseUnitCountFromPackageSize(packageSizeText);
  const itemAmount = Number(itemPrice);

  if (!parsedPackage || !Number.isFinite(itemAmount) || parsedPackage.count <= 0) {
    return null;
  }

  return {
    label: packageSizeText,
    setCount: 1,
    setLabel: "単品",
    totalPrice: itemAmount,
    unitCount: parsedPackage.count,
    unitLabel: parsedPackage.label,
    pricePerUnit: roundToSingleDecimal(itemAmount / parsedPackage.count),
    confidence: "derived",
    sourceText: packageSizeText
  };
}

function parseMatchIndex(match) {
  return match.index + match[1].length;
}

function isLikelyUnitPriceContext(text, index) {
  const nextChunk = text.slice(index, index + 24);
  return /^\s*(?:\/|円\s*\/|[()（）]\s*1?\s*(?:錠|本|tablet|tab|capsule|cap))/i.test(nextChunk);
}

export function htmlToText(html) {
  if (!html) {
    return "";
  }

  const withBreaks = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/?(?:p|div|section|article|aside|header|footer|main|nav|li|ul|ol|table|thead|tbody|tfoot|tr|td|th|h[1-6]|br)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const decoded = decodeHtmlEntities(withBreaks);
  const lines = decoded
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => normalizeWhitespace(line))
    .filter(Boolean);

  return lines.join("\n");
}

export function parseUnitCountFromPackageSize(value) {
  if (!value) {
    return null;
  }

  const match = /(\d{1,4})\s*(錠|tablet(?:s)?|tabs?|capsule(?:s)?|caps?|本)(?=\s|$|[()（）,，.。/])/i.exec(String(value));
  if (!match) {
    return null;
  }

  return {
    count: Number(match[1]),
    label: normalizeUnitLabel(match[2])
  };
}

export function extractPackageOffersFromText(text, { basePackageSize = null, maxDistance = 96 } = {}) {
  const normalizedText = normalizeWhitespace(String(text || "").replace(/\r\n?/g, "\n"));
  if (!normalizedText) {
    return [];
  }

  const basePackage = parseUnitCountFromPackageSize(basePackageSize);
  const prices = collectMatches(PRICE_RE, normalizedText, (match) => ({
    raw: match[2],
    totalPrice: toInteger(match[2]),
    index: parseMatchIndex(match)
  })).filter((entry) => !isLikelyUnitPriceContext(normalizedText, entry.index + String(entry.raw).length + 1));
  const units = collectMatches(UNIT_RE, normalizedText, (match) => ({
    raw: match[2],
    value: Number(match[2]),
    label: normalizeUnitLabel(match[3]),
    index: parseMatchIndex(match)
  }));
  const sets = collectMatches(SET_RE, normalizedText, (match) => ({
    raw: match[2],
    value: Number(match[2]),
    label: match[3],
    index: parseMatchIndex(match)
  }));

  const dedupe = new Set();
  const offers = [];

  for (const price of prices) {
    const lineRange = findLineRange(normalizedText, price.index);
    const lineUnits = filterMatchesInRange(units, lineRange.start, lineRange.end);
    const lineSets = filterMatchesInRange(sets, lineRange.start, lineRange.end);

    if (/(送料|送料無料)/u.test(lineRange.text) && !lineUnits.length && !lineSets.length) {
      continue;
    }

    const nearestUnit = findNearestMatch(lineUnits.length ? lineUnits : units, price.index, maxDistance);
    const nearestSet = findNearestMatch(lineSets.length ? lineSets : sets, price.index, maxDistance);
    const sourceText = normalizeWhitespace(
      normalizedText.slice(
        Math.max(0, price.index - maxDistance),
        Math.min(normalizedText.length, price.index + maxDistance)
      )
    );

    let unitCount = nearestUnit?.value ?? basePackage?.count ?? null;
    const unitLabel = nearestUnit?.label ?? basePackage?.label ?? "錠";
    const setCount = nearestSet?.value ?? 1;
    let confidence = nearestUnit ? "high" : basePackage ? "medium" : "low";

    if (!unitCount || unitCount <= 0) {
      continue;
    }

    if (nearestSet && basePackage?.count && (!nearestUnit || nearestUnit.value === basePackage.count)) {
      unitCount = basePackage.count * nearestSet.value;
      confidence = nearestUnit ? "high" : "medium";
    }

    if (nearestSet && !basePackage && !nearestUnit) {
      continue;
    }

    if (basePackage?.count && unitCount < basePackage.count) {
      continue;
    }

    const key = `${price.totalPrice}:${unitCount}:${unitLabel}`;
    if (dedupe.has(key)) {
      continue;
    }

    dedupe.add(key);
    offers.push({
      label: nearestSet ? `${nearestSet.value}${nearestSet.label}` : `${unitCount}${unitLabel}`,
      setCount,
      setLabel: nearestSet?.label || "単品",
      totalPrice: price.totalPrice,
      unitCount,
      unitLabel,
      pricePerUnit: roundToSingleDecimal(price.totalPrice / unitCount),
      confidence,
      sourceText
    });
  }

  const bestOfferByUnitKey = new Map();

  for (const offer of offers) {
    const key = `${offer.unitCount}:${offer.unitLabel}`;
    const existing = bestOfferByUnitKey.get(key);

    if (!existing || offer.totalPrice < existing.totalPrice) {
      bestOfferByUnitKey.set(key, offer);
    }
  }

  return [...bestOfferByUnitKey.values()].sort((left, right) => {
    if (left.pricePerUnit !== right.pricePerUnit) {
      return left.pricePerUnit - right.pricePerUnit;
    }

    if (left.totalPrice !== right.totalPrice) {
      return left.totalPrice - right.totalPrice;
    }

    return left.unitCount - right.unitCount;
  });
}

export function buildPackageOfferSummaryFromRows(rows, { fallbackPackageSize = null } = {}) {
  if (!Array.isArray(rows) || !rows.length) {
    return {
      packageOffers: [],
      bestPackageOffer: null
    };
  }

  const dedupe = new Set();
  const offers = [];

  for (const row of rows) {
    const sourceText = normalizeWhitespace(
      [
        row.labelText,
        row.setText,
        row.qtyText,
        row.packageSizeText,
        row.priceText,
        row.unitPriceText
      ].filter(Boolean).join(" ")
    );
    const label = normalizeWhitespace(
      row.labelText || row.setText || row.packageSizeText || row.qtyText || sourceText
    );
    const packageInfo = (
      parseUnitCountFromPackageSize(row.qtyText)
      || parseUnitCountFromPackageSize(row.packageSizeText)
      || parseUnitCountFromPackageSize(row.labelText)
      || parseUnitCountFromPackageSize(sourceText)
      || parseUnitCountFromPackageSize(fallbackPackageSize)
    );
    const totalPrice = extractLastCurrencyAmount(row.priceText || row.totalPrice || sourceText);

    if (!packageInfo || !totalPrice || packageInfo.count <= 0) {
      continue;
    }

    const setMatch = EXTENDED_SET_RE.exec(
      row.setText || row.labelText || row.packageSizeText || sourceText
    );
    const setCount = setMatch ? Number(setMatch[1]) : 1;
    const setLabel = setMatch?.[2] || "単品";
    const directUnitPrice = extractLastCurrencyAmount(row.unitPriceText)
      || extractLastNumericAmount(row.unitPriceText);
    const pricePerUnit = directUnitPrice || roundToSingleDecimal(totalPrice / packageInfo.count);
    const key = `${totalPrice}:${packageInfo.count}:${packageInfo.label}:${label}`;

    if (dedupe.has(key)) {
      continue;
    }

    dedupe.add(key);
    offers.push({
      label,
      setCount,
      setLabel,
      totalPrice,
      unitCount: packageInfo.count,
      unitLabel: packageInfo.label,
      pricePerUnit,
      confidence: "selector",
      sourceText
    });
  }

  const packageOffers = offers.sort((left, right) => {
    if (left.pricePerUnit !== right.pricePerUnit) {
      return left.pricePerUnit - right.pricePerUnit;
    }

    if (left.totalPrice !== right.totalPrice) {
      return left.totalPrice - right.totalPrice;
    }

    return left.unitCount - right.unitCount;
  });

  return {
    packageOffers,
    bestPackageOffer: selectBestPackageOffer(packageOffers)
  };
}

export function selectBestPackageOffer(offers) {
  if (!Array.isArray(offers) || !offers.length) {
    return null;
  }

  return [...offers].sort((left, right) => {
    if (left.pricePerUnit !== right.pricePerUnit) {
      return left.pricePerUnit - right.pricePerUnit;
    }

    if (left.totalPrice !== right.totalPrice) {
      return left.totalPrice - right.totalPrice;
    }

    return left.unitCount - right.unitCount;
  })[0];
}

export function selectComparablePackageOffer(offers, packageSizeText) {
  const basePackage = parseUnitCountFromPackageSize(packageSizeText);
  if (!basePackage || !Array.isArray(offers) || !offers.length) {
    return null;
  }

  const candidates = offers.filter((offer) => (
    offer.unitCount === basePackage.count && offer.unitLabel === basePackage.label
  ));

  if (!candidates.length) {
    return null;
  }

  return [...candidates].sort((left, right) => {
    if (left.totalPrice !== right.totalPrice) {
      return left.totalPrice - right.totalPrice;
    }

    return left.pricePerUnit - right.pricePerUnit;
  })[0];
}

export function enrichExtractionWithPackageOffers({
  text = "",
  html = "",
  basePackageSize = null,
  fallbackItemPrice = null
} = {}) {
  const normalizedText = text ? normalizeWhitespace(text) : htmlToText(html);
  const packageOffers = extractPackageOffersFromText(normalizedText, {
    basePackageSize
  });
  const bestPackageOffer = selectBestPackageOffer(packageOffers);
  const fallbackPackageOffer = bestPackageOffer || buildFallbackPackageOffer({
    itemPrice: fallbackItemPrice,
    packageSizeText: basePackageSize
  });

  return {
    sourceText: normalizedText,
    packageOffers,
    bestPackageOffer: bestPackageOffer || fallbackPackageOffer
  };
}
