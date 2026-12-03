import { z } from "zod";
import { db } from "@/lib/db";
import { runD1Batch } from "@/lib/d1-batch";
import {
  ApiError,
  assertSameOrigin,
  clientIp,
  handleApiError,
  ok,
  parseBody,
  requirePermission,
} from "@/lib/api-helpers";
import { writeAudit } from "@/lib/audit";
import { revalidateContent } from "@/lib/content";

/**
 * PATCH /api/admin/news/reorder — { ids: string[] } (content:write)
 */

const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Provide at least one post id").max(200),
});

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, reorderSchema);

    const existing = await db.newsPost.findMany({
      where: { id: { in: body.ids } },
      select: { id: true },
    });
    if (existing.length !== body.ids.length) {
      throw new ApiError(422, "One or more posts no longer exist", "VALIDATION");
    }

    await runD1Batch(
      body.ids.map((id, index) => ({
        sql: 'UPDATE "NewsPost" SET "order" = ? WHERE "id" = ?',
        params: [index, id],
      })),
    );

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "NewsPost",
      entityId: "reorder",
      before: { ids: body.ids },
      after: { ids: body.ids, note: "order = array index" },
      ip: clientIp(request),
    });
    revalidateContent(["news"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
