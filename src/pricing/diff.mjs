const CURRENCY_SCALE = {
  JPY: 0,
  USD: 2,
  EUR: 2
};

export function normalizeNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const cleaned = String(value).replace(/[^0-9.-]/g, "");
  if (!cleaned) {
    return null;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

export function roundMoney(value, currency = "JPY") {
  const scale = CURRENCY_SCALE[currency] ?? 2;
  const factor = 10 ** scale;
  return Math.round(value * factor) / factor;
}

export function computeTotal(itemPrice, shippingPrice = null, currency = "JPY") {
  const safeItem = normalizeNumber(itemPrice) ?? 0;
  const safeShipping = normalizeNumber(shippingPrice) ?? 0;
  return roundMoney(safeItem + safeShipping, currency);
}

export function buildObservationKey(observation) {
  return `${observation.vendorId}:${observation.vendorListingId}:${observation.productId ?? "unmapped"}`;
}

export function createPriceChangeEvent(previous, current) {
  if (!previous) {
    return {
      changeType: "first_seen",
      previousTotalPrice: null,
      currentTotalPrice: current.totalPrice,
      diffAmount: null,
      diffPercent: null
    };
  }

  if (previous.stockStatus !== current.stockStatus) {
    return {
      changeType: "stock_changed",
      previousTotalPrice: previous.totalPrice,
      currentTotalPrice: current.totalPrice,
      diffAmount: current.totalPrice - previous.totalPrice,
      diffPercent: previous.totalPrice ? ((current.totalPrice - previous.totalPrice) / previous.totalPrice) * 100 : null
    };
  }

  if ((previous.shippingPrice ?? 0) !== (current.shippingPrice ?? 0) && previous.itemPrice === current.itemPrice) {
    return {
      changeType: "shipping_changed",
      previousTotalPrice: previous.totalPrice,
      currentTotalPrice: current.totalPrice,
      diffAmount: current.totalPrice - previous.totalPrice,
      diffPercent: previous.totalPrice ? ((current.totalPrice - previous.totalPrice) / previous.totalPrice) * 100 : null
    };
  }

  if (current.totalPrice < previous.totalPrice) {
    return {
      changeType: "price_down",
      previousTotalPrice: previous.totalPrice,
      currentTotalPrice: current.totalPrice,
      diffAmount: current.totalPrice - previous.totalPrice,
      diffPercent: ((current.totalPrice - previous.totalPrice) / previous.totalPrice) * 100
    };
  }

  if (current.totalPrice > previous.totalPrice) {
    return {
      changeType: "price_up",
      previousTotalPrice: previous.totalPrice,
      currentTotalPrice: current.totalPrice,
      diffAmount: current.totalPrice - previous.totalPrice,
      diffPercent: ((current.totalPrice - previous.totalPrice) / previous.totalPrice) * 100
    };
  }

  return null;
}

export function diffObservations(previousObservations, nextObservations, minimumPercent = 0) {
  const previousMap = new Map(previousObservations.map((entry) => [buildObservationKey(entry), entry]));
  const events = [];

  for (const next of nextObservations) {
    const key = buildObservationKey(next);
    const previous = previousMap.get(key);
    const event = createPriceChangeEvent(previous, next);

    if (!event) {
      continue;
    }

    const percent = Math.abs(event.diffPercent ?? 0);
    if (event.changeType === "first_seen" || event.changeType === "stock_changed" || percent >= minimumPercent) {
      events.push({
        ...event,
        vendorId: next.vendorId,
        vendorListingId: next.vendorListingId,
        productId: next.productId,
        observedAt: next.observedAt
      });
    }
  }

  return events;
}
