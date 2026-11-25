import { db } from "@/lib/db";
import { handleApiError, ok, requirePermission } from "@/lib/api-helpers";
import { serializePlan } from "@/components/admin/pricing/shared";

/**
 * GET /api/admin/pricing — all plans ordered, features parsed (content:read).
 * Plans are created/seeded only; this area edits them via PUT /api/admin/pricing/[id].
 */

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.pricingPlan.findMany({ orderBy: { order: "asc" } });
    return ok({ plans: rows.map(serializePlan) });
  } catch (err) {
    return handleApiError(err, request);
  }
}
