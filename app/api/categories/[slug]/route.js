import { getCategoryPageData } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const resolvedParams = await params;
  const payload = await getCategoryPageData(resolvedParams.slug);

  if (!payload) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  return Response.json(payload);
}
