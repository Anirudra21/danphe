import { z } from "zod";
import { db } from "@/lib/db";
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
import { serializePlan } from "@/components/admin/pricing/shared";

/**
 * PUT /api/admin/pricing/[id] — update a plan (content:write)
 * { name?, description? <= 300, highlight?, features? (1-60 strings <= 300), order? }
 */

const updateSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80).optional(),
    description: z.string().trim().max(300, "Description is limited to 300 characters").optional(),
    highlight: z.boolean().optional(),
    features: z
      .array(z.string().trim().min(1, "Features cannot be empty").max(300, "Each feature is limited to 300 characters"))
      .min(1, "Keep at least one feature")
      .max(60, "At most 60 features are supported")
      .optional(),
    order: z.number().int().min(0).optional(),
  })
  .refine(
    (v) =>
      v.name !== undefined ||
      v.description !== undefined ||
      v.highlight !== undefined ||
      v.features !== undefined ||
      v.order !== undefined,
    { message: "Provide at least one field to update" }
  );

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.pricingPlan.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Pricing plan not found", "NOT_FOUND");

    const data: {
      name?: string;
      description?: string;
      highlight?: boolean;
      features?: string;
      order?: number;
    } = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.description !== undefined) data.description = body.description;
    if (body.highlight !== undefined) data.highlight = body.highlight;
    if (body.features !== undefined) data.features = JSON.stringify(body.features);
    if (body.order !== undefined) data.order = body.order;

    const updated = await db.pricingPlan.update({ where: { id }, data });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "PricingPlan",
      entityId: id,
      before: serializePlan(before),
      after: serializePlan(updated),
      ip: clientIp(request),
    });
    revalidateContent(["pricing"]);

    return ok({ plan: serializePlan(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}
