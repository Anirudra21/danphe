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
import { moduleCreateSchema, moduleUpdateSchema } from "@/lib/modules";
import {
  descriptionTextOf,
  parseStringArray,
  sanitizeModuleDescription,
  serializeFaq,
  serializeModule,
} from "@/lib/module-server";

/**
 * GET    /api/admin/modules/:id — module + its MODULE-scope FAQs.
 * PUT    /api/admin/modules/:id — update (partial fields; optional `faqs`
 *         array replaces the module-scoped FAQs transactionally).
 * PATCH  /api/admin/modules/:id — alias of PUT (used by inline toggles).
 * DELETE /api/admin/modules/:id — delete module + its MODULE-scope FAQs.
 */

interface Ctx {
  params: Promise<{ id: string }>;
}

function toIssues(error: {
  issues: readonly { path: readonly PropertyKey[]; message: string }[];
}) {
  return error.issues.map((i) => ({
    path: i.path.map((p) => (typeof p === "number" ? p : String(p))),
    message: i.message,
  }));
}

export async function GET(_request: Request, { params }: Ctx) {
  try {
    await requirePermission("content:read");
    const { id } = await params;
    const row = await db.module.findUnique({ where: { id } });
    if (!row) throw new ApiError(404, "Module not found", "NOT_FOUND");
    const faqRows = await db.faq.findMany({
      where: { scope: "MODULE", moduleSlug: row.slug },
      orderBy: { order: "asc" },
    });
    return ok({
      module: serializeModule(row, faqRows.length),
      faqs: faqRows.map(serializeFaq),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

async function updateModule(request: Request, id: string) {
  assertSameOrigin(request); // CSRF guard — must run first
  const user = await requirePermission("content:write");
  const body = await parseBody(request, moduleUpdateSchema);

  const existing = await db.module.findUnique({ where: { id } });
  if (!existing) throw new ApiError(404, "Module not found", "NOT_FOUND");

  // Slug uniqueness when it changes.
  if (body.slug !== undefined && body.slug !== existing.slug) {
    const clash = await db.module.findFirst({
      where: { slug: body.slug, id: { not: id } },
      select: { id: true },
    });
    if (clash) {
      throw new ApiError(
        409,
        `The slug "${body.slug}" is already used by another module`,
        "slug-exists"
      );
    }
  }

  const categoryChanged = body.category !== undefined && body.category !== existing.category;

  // Merge with existing values, then run the full create-schema validation on
  // the merged result (covers keyFeatures ⊆ features, length limits, ...).
  const features =
    body.features !== undefined ? body.features.filter((f) => f.trim().length > 0) : parseStringArray(existing.features);
  const merged = {
    title: body.title ?? existing.title,
    slug: body.slug ?? existing.slug,
    category: body.category ?? existing.category,
    tagline: body.tagline ?? existing.tagline,
    description: body.description ?? existing.description,
    features,
    keyFeatures: body.keyFeatures !== undefined ? body.keyFeatures : parseStringArray(existing.keyFeatures),
    iconPath: body.iconPath ?? existing.iconPath,
    imagePath: body.imagePath ?? existing.imagePath,
    imageAlt: body.imageAlt ?? existing.imageAlt,
    seoTitle: body.seoTitle !== undefined ? body.seoTitle : existing.seoTitle,
    seoDescription: body.seoDescription !== undefined ? body.seoDescription : existing.seoDescription,
    published: body.published ?? existing.published,
  };
  const validated = moduleCreateSchema.safeParse(merged);
  if (!validated.success) {
    const err = new ApiError(422, "Validation failed", "VALIDATION") as ApiError & {
      issues: { path: (string | number)[]; message: string }[];
    };
    err.issues = toIssues(validated.error);
    throw err;
  }

  const description =
    body.description !== undefined ? sanitizeModuleDescription(body.description) : existing.description;

  // When the category changes, append at the end of the new category so the
  // `order` column stays collision-free within a category.
  let order = existing.order;
  if (categoryChanged) {
    const lastInCategory = await db.module.findFirst({
      where: { category: merged.category },
      orderBy: { order: "desc" },
      select: { order: true },
    });
    order = (lastInCategory?.order ?? -1) + 1;
  }

  const faqsProvided = body.faqs;

  const updatedAt = new Date().toISOString();
  const statements = [
    {
      sql: 'UPDATE "Module" SET "title" = ?, "slug" = ?, "category" = ?, "tagline" = ?, "description" = ?, "descriptionText" = ?, "features" = ?, "keyFeatures" = ?, "iconPath" = ?, "imagePath" = ?, "imageAlt" = ?, "seoTitle" = ?, "seoDescription" = ?, "published" = ?, "order" = ?, "updatedAt" = ? WHERE "id" = ?',
      params: [
        validated.data.title,
        validated.data.slug,
        validated.data.category,
        validated.data.tagline,
        description,
        descriptionTextOf(description),
        JSON.stringify(features),
        JSON.stringify(validated.data.keyFeatures.filter((key) => features.includes(key))),
        validated.data.iconPath,
        validated.data.imagePath,
        validated.data.imageAlt,
        validated.data.seoTitle || null,
        validated.data.seoDescription || null,
        Number(validated.data.published),
        order,
        updatedAt,
        id,
      ],
    },
  ];

  if (faqsProvided !== undefined) {
    statements.push({
      sql: 'DELETE FROM "Faq" WHERE "scope" = ? AND "moduleSlug" = ?',
      params: ["MODULE", existing.slug],
    });
    for (const [index, faq] of faqsProvided.entries()) {
      statements.push({
        sql: 'INSERT INTO "Faq" ("id", "question", "answer", "scope", "moduleSlug", "order", "createdAt", "updatedAt") VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        params: [
          crypto.randomUUID(),
          faq.question,
          faq.answer,
          "MODULE",
          validated.data.slug,
          index,
          updatedAt,
          updatedAt,
        ],
      });
    }
  }

  await runD1Batch(statements);
  const updated = await db.module.findUniqueOrThrow({ where: { id } });

  const faqRows = await db.faq.findMany({
    where: { scope: "MODULE", moduleSlug: updated.slug },
    orderBy: { order: "asc" },
  });

  await writeAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: "UPDATE",
    entity: "Module",
    entityId: id,
    before: serializeModule(existing),
    after: {
      ...serializeModule(updated, faqRows.length),
      faqs: faqRows.map(serializeFaq),
    },
    ip: clientIp(request),
  });
  revalidateContent(faqsProvided !== undefined ? ["modules", "faqs"] : ["modules"]);

  return ok({
    module: serializeModule(updated, faqRows.length),
    faqs: faqRows.map(serializeFaq),
  });
}

export async function PUT(request: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return await updateModule(request, id);
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    return await updateModule(request, id);
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const existing = await db.module.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Module not found", "NOT_FOUND");

    const faqCount = await db.faq.count({
      where: { scope: "MODULE", moduleSlug: existing.slug },
    });

    await runD1Batch([
      {
        sql: 'DELETE FROM "Faq" WHERE "scope" = ? AND "moduleSlug" = ?',
        params: ["MODULE", existing.slug],
      },
      {
        sql: 'DELETE FROM "Module" WHERE "id" = ?',
        params: [id],
      },
    ]);

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "Module",
      entityId: id,
      before: { ...serializeModule(existing, faqCount), deletedFaqCount: faqCount },
      ip: clientIp(request),
    });
    revalidateContent(["modules", "faqs"]);

    return ok({ deleted: true, faqCount });
  } catch (err) {
    return handleApiError(err, request);
  }
}
