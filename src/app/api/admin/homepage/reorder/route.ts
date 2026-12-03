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
 * PATCH /api/admin/homepage/reorder — { keys: string[] } (content:write)
 * Assigns order = array index to each listed section key.
 */

const reorderSchema = z.object({
  keys: z
    .array(z.string().trim().min(1))
    .min(1, "Provide at least one section key")
    .max(50, "Too many section keys"),
});

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, reorderSchema);

    const rows = await db.homeSection.findMany({ select: { key: true, order: true } });
    const known = new Set(rows.map((r) => r.key));
    const unknown = body.keys.filter((k) => !known.has(k));
    if (unknown.length > 0) {
      throw new ApiError(422, `Unknown section keys: ${unknown.join(", ")}`, "VALIDATION");
    }

    const before = rows.filter((r) => body.keys.includes(r.key)).map((r) => ({ key: r.key, order: r.order }));
    await runD1Batch(
      body.keys.map((key, index) => ({
        sql: 'UPDATE "HomeSection" SET "order" = ? WHERE "key" = ?',
        params: [index, key],
      })),
    );

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "HomeSection",
      entityId: "reorder",
      before: { sections: before },
      after: { keys: body.keys, note: "order = array index" },
      ip: clientIp(request),
    });
    revalidateContent(["homepage"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
