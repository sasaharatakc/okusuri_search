import { getCategoriesIndex } from "@/src/catalog/repository.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const payload = await getCategoriesIndex();
  return Response.json(payload);
}
