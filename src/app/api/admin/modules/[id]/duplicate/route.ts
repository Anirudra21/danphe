import { db } from "@/lib/db";
import {
  ApiError,
  assertSameOrigin,
  clientIp,
  handleApiError,
  ok,
  requirePermission,
} from "@/lib/api-helpers";
import { writeAudit } from "@/lib/audit";
import { revalidateContent } from "@/lib/content";
import { serializeModule } from "@/lib/module-server";

/**
 * POST /api/admin/modules/:id/duplicate — copy a module with the slug
 * "{slug}-copy-{rand4}", title "{title} (Copy)", published=false and order =
 * max+1 within its category. Module FAQs are not copied.
 */

interface Ctx {
  params: Promise<{ id: string }>;
}

function rand4(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function POST(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const existing = await db.module.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Module not found", "NOT_FOUND");

    // Build a unique copy slug (bounded retries, then falls back to a fresh rand).
    const base = existing.slug.slice(0, 100);
    let newSlug = `${base}-copy-${rand4()}`;
    for (let attempt = 0; attempt < 10; attempt++) {
      const clash = await db.module.findUnique({ where: { slug: newSlug }, select: { id: true } });
      if (!clash) break;
      newSlug = `${base}-copy-${rand4()}`;
    }

    const lastInCategory = await db.module.findFirst({
      where: { category: existing.category },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const copy = await db.module.create({
      data: {
        slug: newSlug,
        title: `${existing.title} (Copy)`,
        category: existing.category,
        order: (lastInCategory?.order ?? -1) + 1,
        tagline: existing.tagline,
        description: existing.description,
        descriptionText: existing.descriptionText,
        features: existing.features,
        keyFeatures: existing.keyFeatures,
        iconPath: existing.iconPath,
        imagePath: existing.imagePath,
        imageAlt: existing.imageAlt,
        seoTitle: existing.seoTitle,
        seoDescription: existing.seoDescription,
        published: false,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "Module",
      entityId: copy.id,
      after: { ...serializeModule(copy), duplicateOf: { id: existing.id, slug: existing.slug } },
      ip: clientIp(request),
    });
    revalidateContent(["modules"]);

    return ok({ module: serializeModule(copy) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
