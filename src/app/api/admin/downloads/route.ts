import { db } from "@/lib/db";
import { handleApiError, ok, requirePermission } from "@/lib/api-helpers";
import { serializeDownload } from "@/components/admin/downloads/shared";

/**
 * GET /api/admin/downloads — both downloadable files with version history (content:read).
 */

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.download.findMany({
      orderBy: { slug: "asc" },
      include: { versions: { orderBy: { version: "desc" } } },
    });
    return ok({ downloads: rows.map(serializeDownload) });
  } catch (err) {
    return handleApiError(err, request);
  }
}
