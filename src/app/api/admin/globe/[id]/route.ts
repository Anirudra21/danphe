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
import { serializeMarker } from "@/components/admin/globe/shared";

/**
 * PUT    /api/admin/globe/[id] — partial update (content:write)
 *        { name?, lat?, lng?, metric?, type?, isHighlighted? }
 *        Setting isHighlighted=true clears the flag on every other marker
 *        (one default/focus country on the public globe).
 * DELETE /api/admin/globe/[id] — remove (content:write)
 */

const updateSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80).optional(),
    lat: z.number().min(-90, "Latitude must be between -90 and 90").max(90, "Latitude must be between -90 and 90").optional(),
    lng: z
      .number()
      .min(-180, "Longitude must be between -180 and 180")
      .max(180, "Longitude must be between -180 and 180")
      .optional(),
    metric: z.string().trim().max(50, "Metric is limited to 50 characters").optional(),
    type: z.enum(["Hospital", "Partner"]).optional(),
    isHighlighted: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.name !== undefined ||
      v.lat !== undefined ||
      v.lng !== undefined ||
      v.metric !== undefined ||
      v.type !== undefined ||
      v.isHighlighted !== undefined,
    { message: "Provide at least one field to update" }
  );

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.globeMarker.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Globe marker not found", "NOT_FOUND");

    if (body.isHighlighted === true) {
      // Exactly one default/focus country: clear the flag on all other rows.
      await db.globeMarker.updateMany({
        where: { isHighlighted: true, NOT: { id } },
        data: { isHighlighted: false },
      });
    }
    const updated = await db.globeMarker.update({ where: { id }, data: body });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "GlobeMarker",
      entityId: id,
      before: serializeMarker(before),
      after: serializeMarker(updated),
      ip: clientIp(request),
    });
    revalidateContent(["globe"]);

    return ok({ marker: serializeMarker(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const before = await db.globeMarker.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Globe marker not found", "NOT_FOUND");

    await db.globeMarker.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "GlobeMarker",
      entityId: id,
      before: serializeMarker(before),
      ip: clientIp(request),
    });
    revalidateContent(["globe"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
