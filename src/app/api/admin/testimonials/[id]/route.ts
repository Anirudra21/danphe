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
import { serializeTestimonial } from "@/components/admin/testimonials/shared";

/**
 * PUT    /api/admin/testimonials/[id] — partial update (content:write)
 *        { quote?, name?, organization?, logoPath?|null, active? }
 * DELETE /api/admin/testimonials/[id] — remove (content:write)
 */

const updateSchema = z
  .object({
    quote: z.string().trim().min(5, "Quote must be at least 5 characters").max(1000).optional(),
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(150).optional(),
    organization: z.string().trim().max(150).optional(),
    logoPath: z.string().trim().min(1).max(500).nullable().optional(),
    active: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.quote !== undefined ||
      v.name !== undefined ||
      v.organization !== undefined ||
      v.logoPath !== undefined ||
      v.active !== undefined,
    { message: "Provide at least one field to update" }
  );

type TestimonialModel = Awaited<ReturnType<typeof db.testimonial.findUniqueOrThrow>>;

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.testimonial.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Testimonial not found", "NOT_FOUND");

    const data: {
      quote?: string;
      name?: string;
      organization?: string;
      logoPath?: string;
      active?: boolean;
    } = {};
    if (body.quote !== undefined) data.quote = body.quote;
    if (body.name !== undefined) data.name = body.name;
    if (body.organization !== undefined) data.organization = body.organization;
    if (body.logoPath !== undefined) data.logoPath = body.logoPath ?? "";
    if (body.active !== undefined) data.active = body.active;

    const updated = await db.testimonial.update({ where: { id }, data });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Testimonial",
      entityId: id,
      before: serializeTestimonial(before),
      after: serializeTestimonial(updated),
      ip: clientIp(request),
    });
    revalidateContent(["testimonials"]);

    return ok({ testimonial: serializeTestimonial(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const before = await db.testimonial.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Testimonial not found", "NOT_FOUND");

    await db.testimonial.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "Testimonial",
      entityId: id,
      before: serializeTestimonial(before),
      ip: clientIp(request),
    });
    revalidateContent(["testimonials"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
