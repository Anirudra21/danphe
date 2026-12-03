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
 * PATCH /api/admin/faqs/reorder  { ids: string[] }
 * Sets `order` to each id's array index, counted per (scope, moduleSlug) group
 * so global and module FAQs never interfere with each other.
 */

const schema = z.object({
  ids: z
    .array(z.string().min(1))
    .min(1, "At least one FAQ id is required")
    .max(300, "At most 300 ids per reorder"),
});

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { ids } = await parseBody(request, schema);

    const rows = await db.faq.findMany({
      where: { id: { in: ids } },
      select: { id: true, scope: true, moduleSlug: true },
    });
    const byId = new Map(rows.map((r) => [r.id, r] as const));
    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length > 0) {
      throw new ApiError(404, "One or more FAQs no longer exist", "NOT_FOUND");
    }

    // Per-group counters (scope + moduleSlug).
    const counters = new Map<string, number>();
    const updates = ids.map((id) => {
      const row = byId.get(id)!;
      const key = `${row.scope}:${row.moduleSlug ?? ""}`;
      const order = counters.get(key) ?? 0;
      counters.set(key, order + 1);
      return { id, order };
    });

    await runD1Batch(
      updates.map((update) => ({
        sql: 'UPDATE "Faq" SET "order" = ? WHERE "id" = ?',
        params: [update.order, update.id],
      })),
    );

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Faq",
      after: { reorder: updates },
      ip: clientIp(request),
    });
    revalidateContent(["faqs"]);

    return ok({ reordered: updates.length });
  } catch (err) {
    return handleApiError(err, request);
  }
}
