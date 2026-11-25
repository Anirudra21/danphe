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
import { moduleCreateSchema } from "@/lib/modules";
import {
  descriptionTextOf,
  sanitizeModuleDescription,
  serializeModule,
} from "@/lib/module-server";

/**
 * GET  /api/admin/modules — every module (both categories, incl. unpublished)
 * ordered CORE-first then by order, with parsed features arrays + FAQ counts.
 *
 * POST /api/admin/modules — create (content:write). Slug conflicts answer 409.
 */

export async function GET() {
  try {
    await requirePermission("content:read");
    const [rows, faqCounts] = await Promise.all([
      db.module.findMany({ orderBy: { order: "asc" } }),
      db.faq.groupBy({
        by: ["moduleSlug"],
        where: { scope: "MODULE" },
        _count: { _all: true },
      }),
    ]);
    const counts = new Map<string, number>();
    for (const c of faqCounts) {
      if (c.moduleSlug) counts.set(c.moduleSlug, c._count._all);
    }
    const modules = rows
      .map((r) => serializeModule(r, counts.get(r.slug) ?? 0))
      // CORE modules first (matches site navigation order)
      .sort((a, b) =>
        a.category === b.category ? a.order - b.order : a.category === "CORE" ? -1 : 1
      );
    return ok({ modules });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const data = await parseBody(request, moduleCreateSchema);

    const clash = await db.module.findUnique({
      where: { slug: data.slug },
      select: { id: true, title: true },
    });
    if (clash) {
      throw new ApiError(
        409,
        `The slug "${data.slug}" is already used by another module`,
        "slug-exists"
      );
    }

    const description = sanitizeModuleDescription(data.description);
    const features = data.features.filter((f) => f.trim().length > 0);
    const keyFeatures = data.keyFeatures.filter((k) => features.includes(k));

    const lastInCategory = await db.module.findFirst({
      where: { category: data.category },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const created = await db.module.create({
      data: {
        slug: data.slug,
        title: data.title,
        category: data.category,
        order: (lastInCategory?.order ?? -1) + 1,
        tagline: data.tagline,
        description,
        descriptionText: descriptionTextOf(description),
        features: JSON.stringify(features),
        keyFeatures: JSON.stringify(keyFeatures),
        iconPath: data.iconPath,
        imagePath: data.imagePath,
        imageAlt: data.imageAlt,
        seoTitle: data.seoTitle || null,
        seoDescription: data.seoDescription || null,
        published: data.published,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "Module",
      entityId: created.id,
      after: serializeModule(created),
      ip: clientIp(request),
    });
    revalidateContent(["modules"]);

    return ok({ module: serializeModule(created) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
