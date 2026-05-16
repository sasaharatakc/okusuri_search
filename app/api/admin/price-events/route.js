import { getAdminPriceEventsData } from "@/src/admin/repository.mjs";

export const runtime = "nodejs";

export async function GET() {
  return Response.json(await getAdminPriceEventsData());
}
