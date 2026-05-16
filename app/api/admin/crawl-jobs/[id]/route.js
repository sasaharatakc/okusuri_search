import { getAdminCrawlJobDetailData } from "@/src/admin/repository.mjs";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const resolvedParams = await params;
  const payload = await getAdminCrawlJobDetailData(resolvedParams.id);

  if (!payload) {
    return Response.json({
      message: "Crawl job not found"
    }, {
      status: 404
    });
  }

  return Response.json(payload);
}
