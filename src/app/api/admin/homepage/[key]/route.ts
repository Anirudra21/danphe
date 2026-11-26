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

/**
 * PUT /api/admin/homepage/[key] — save one section (content:write).
 *
 * Body: { content: object, visible?: boolean, order?: int >= 0 }
 * The content payload is validated per section key:
 *   hero   — badge/heading/subtitle, two CTAs, 1-6 stats {icon enum, value, suffix, label}
 *   about  — { points: 1-10 strings <= 200 }
 *   cta    — badge/heading/text + primary/secondary CTAs
 *   other  — any plain object (visibility and order only)
 * `visible` and `order` are optional: omitting one keeps the stored value, so a
 * visibility toggle can never silently regress the section's order.
 */

const ctaLink = z.object({
  label: z.string().trim().min(1, "CTA label is required").max(60),
  href: z.string().trim().min(1, "CTA link is required").max(300),
});

const heroSchema = z.object({
  badge: z.string().trim().min(1, "Badge is required").max(150),
  heading: z.string().trim().min(1, "Heading is required").max(200),
  subtitle: z.string().trim().min(1, "Subtitle is required").max(300),
  ctaPrimary: ctaLink,
  ctaSecondary: ctaLink,
  stats: z
    .array(
      z.object({
        icon: z.enum(["Building2", "Layers", "Globe", "Clock"]),
        value: z.number().min(0).max(100000),
        suffix: z.string().max(10),
        label: z.string().trim().min(1, "Stat label is required").max(60),
      })
    )
    .min(1, "Keep at least one stat")
    .max(6, "At most 6 stats are supported"),
});

const aboutSchema = z.object({
  points: z
    .array(z.string().trim().min(1, "Points cannot be empty").max(200))
    .min(1, "Keep at least one point")
    .max(10, "At most 10 points are supported"),
});

const ctaSchema = z.object({
  badge: z.string().trim().max(120).optional().default(""),
  heading: z.string().trim().min(1, "Heading is required").max(200),
  text: z.string().trim().min(1, "Text is required").max(300),
  primaryCta: ctaLink,
  secondaryCta: ctaLink,
});

const otherSchema = z.record(z.string(), z.unknown());

function contentSchemaFor(key: string): z.ZodTypeAny {
  if (key === "hero") return heroSchema;
  if (key === "about") return aboutSchema;
  if (key === "cta") return ctaSchema;
  return otherSchema;
}

const bodySchema = z.object({
  content: z.unknown(),
  visible: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
  // Saving requires either content or one of the flags.
});

export async function PUT(request: Request, { params }: { params: Promise<{ key: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { key } = await params;

    const before = await db.homeSection.findUnique({ where: { key } });
    if (!before) throw new ApiError(404, "Homepage section not found", "NOT_FOUND");

    const body = await parseBody(request, bodySchema);
    if (typeof body.content !== "object" || body.content === null || Array.isArray(body.content)) {
      throw new ApiError(422, "Content must be a JSON object", "VALIDATION");
    }

    const schema = contentSchemaFor(key);
    const result = schema.safeParse(body.content);
    if (!result.success) {
      const err = new ApiError(422, "Validation failed", "VALIDATION") as ApiError & {
        issues: { path: (string | number)[]; message: string }[];
      };
      err.issues = result.error.issues.map((i) => ({
        path: i.path.map((p) => (typeof p === "number" ? p : String(p))),
        message: i.message,
      }));
      throw err;
    }

    const updated = await db.homeSection.update({
      where: { key },
      data: {
        content: JSON.stringify(result.data),
        ...(body.visible !== undefined ? { visible: body.visible } : {}),
        ...(body.order !== undefined ? { order: body.order } : {}),
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "HomeSection",
      entityId: updated.id,
      before: {
        key,
        content: before.content,
        visible: before.visible,
        order: before.order,
      },
      after: {
        key,
        content: updated.content,
        visible: updated.visible,
        order: updated.order,
      },
      ip: clientIp(request),
    });
    revalidateContent(["homepage"]);

    return ok({
      section: {
        id: updated.id,
        key: updated.key,
        content: result.data as Record<string, unknown>,
        visible: updated.visible,
        order: updated.order,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}
