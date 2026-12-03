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
 * PATCH /api/admin/clients/reorder — { ids: string[] } (content:write)
 * Assigns order = array index to every listed client. Unknown ids 422.
 */

const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "Provide at least one client id").max(500),
});

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, reorderSchema);

    const existing = await db.client.findMany({
      where: { id: { in: body.ids } },
      select: { id: true, order: true },
    });
    if (existing.length !== body.ids.length) {
      throw new ApiError(422, "One or more clients no longer exist", "VALIDATION");
    }

    const before = existing.map((c) => ({ id: c.id, order: c.order }));
    await runD1Batch(
      body.ids.map((id, index) => ({
        sql: 'UPDATE "Client" SET "order" = ? WHERE "id" = ?',
        params: [index, id],
      })),
    );

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Client",
      entityId: "reorder",
      before: { ids: body.ids },
      after: { ids: body.ids, note: "order = array index" },
      ip: clientIp(request),
    });
    revalidateContent(["clients"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
