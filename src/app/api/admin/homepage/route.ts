import { db } from "@/lib/db";
import { handleApiError, ok, requirePermission } from "@/lib/api-helpers";

/**
 * GET /api/admin/homepage — all sections ordered with parsed content (content:read).
 */

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.homeSection.findMany({ orderBy: { order: "asc" } });
    return ok({
      sections: rows.map((r) => {
        let content: Record<string, unknown> = {};
        try {
          const parsed = JSON.parse(r.content);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            content = parsed as Record<string, unknown>;
          }
        } catch {
          content = {};
        }
        return {
          id: r.id,
          key: r.key,
          content,
          visible: r.visible,
          order: r.order,
          updatedAt: r.updatedAt.toISOString(),
        };
      }),
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}
