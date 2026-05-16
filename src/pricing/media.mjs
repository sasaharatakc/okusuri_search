function pushCandidate(candidates, value) {
  if (typeof value !== "string") {
    return;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return;
  }

  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:image/")
  ) {
    candidates.push(trimmed);
  }
}

function collectArrayCandidates(candidates, value) {
  if (!Array.isArray(value)) {
    return;
  }

  for (const entry of value) {
    if (typeof entry === "string") {
      pushCandidate(candidates, entry);
      continue;
    }

    if (entry && typeof entry === "object") {
      pushCandidate(candidates, entry.url);
      pushCandidate(candidates, entry.src);
      pushCandidate(candidates, entry.imageUrl);
      pushCandidate(candidates, entry.href);
    }
  }
}

export function extractImageCandidates({ extracted = {}, responseData = {} } = {}) {
  const payload = responseData?.data ? responseData.data : responseData;
  const candidates = [];

  pushCandidate(candidates, extracted.primaryImageUrl);
  collectArrayCandidates(candidates, extracted.imageCandidates);
  collectArrayCandidates(candidates, payload?.images);
  pushCandidate(candidates, payload?.branding?.images?.ogImage);
  pushCandidate(candidates, payload?.metadata?.ogImage);
  pushCandidate(candidates, payload?.metadata?.image);

  return [...new Set(candidates)];
}

export function selectPrimaryImageUrl(input = {}) {
  return extractImageCandidates(input)[0] || null;
}
