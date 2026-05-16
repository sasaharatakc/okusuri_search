import { getProductsApiPayload } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request) {
  const url = new URL(request.url);
  const queryText = url.searchParams.get("q") || "";
  const categorySlug = url.searchParams.get("category") || "";

  const payload = await getProductsApiPayload({
    queryText,
    categorySlug
  });

  return Response.json(payload);
}
