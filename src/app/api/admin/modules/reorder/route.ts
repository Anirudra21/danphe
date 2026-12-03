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
 * PATCH /api/admin/modules/reorder  { ids: string[] }
 * Sets `order` to each id's array index, counted per category so a mixed
 * payload still produces clean per-category sequences.
 */

const schema = z.object({
  ids: z
    .array(z.string().min(1))
    .min(1, "At least one module id is required")
    .max(200, "At most 200 ids per reorder"),
});

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { ids } = await parseBody(request, schema);

    const rows = await db.module.findMany({
      where: { id: { in: ids } },
      select: { id: true, category: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r] as const));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length > 0) {
      throw new ApiError(404, "One or more modules no longer exist", "NOT_FOUND");
    }

    // Per-category counters: the client sends one category at a time, but a
    // combined payload still yields correct within-category sequences.
    const counters = new Map<string, number>();
    const updates = ids.map((id) => {
      const category = byId.get(id)!.category;
      const order = counters.get(category) ?? 0;
      counters.set(category, order + 1);
      return { id, category, order };
    });

    await runD1Batch(
      updates.map((update) => ({
        sql: 'UPDATE "Module" SET "order" = ? WHERE "id" = ?',
        params: [update.order, update.id],
      })),
    );

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Module",
      after: { reorder: updates },
      ip: clientIp(request),
    });
    revalidateContent(["modules"]);

    return ok({ reordered: updates.length });
  } catch (err) {
    return handleApiError(err, request);
  }
}
