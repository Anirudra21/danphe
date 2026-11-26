import { z } from "zod";
import { db } from "@/lib/db";
import {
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
 * GET  /api/admin/testimonials  — all testimonials ordered (content:read)
 * POST /api/admin/testimonials  — create (content:write)
 *        { quote 5-1000, name 2-150, organization? ≤150, logoPath? ≤500 }
 */

const createSchema = z.object({
  quote: z.string().trim().min(5, "Quote must be at least 5 characters").max(1000),
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
  organization: z.string().trim().max(150).optional().default(""),
  logoPath: z.string().trim().max(500).nullable().optional().default(""),
});

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.testimonial.findMany({ orderBy: { order: "asc" } });
    return ok({ testimonials: rows.map(serializeTestimonial) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, createSchema);

    const last = await db.testimonial.findFirst({
      orderBy: { order: "desc" },
      select: { order: true },
    });
    const testimonial = await db.testimonial.create({
      data: {
        quote: body.quote,
        name: body.name,
        organization: body.organization,
        logoPath: body.logoPath ?? "",
        order: (last?.order ?? -1) + 1,
        active: true,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "Testimonial",
      entityId: testimonial.id,
      after: serializeTestimonial(testimonial),
      ip: clientIp(request),
    });
    revalidateContent(["testimonials"]);

    return ok({ testimonial: serializeTestimonial(testimonial) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
