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
import { faqUpdateSchema } from "@/lib/faqs";
import { serializeFaq } from "@/lib/module-server";

/**
 * PUT    /api/admin/faqs/:id — update question/answer (and moduleSlug for
 *         MODULE-scope rows).
 * DELETE /api/admin/faqs/:id — delete.
 */

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, faqUpdateSchema);

    const existing = await db.faq.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "FAQ not found", "NOT_FOUND");

    // Only MODULE-scope rows may reference a moduleSlug.
    const nextModuleSlug =
      body.moduleSlug !== undefined ? body.moduleSlug : existing.moduleSlug;
    if (existing.scope === "GLOBAL" && nextModuleSlug) {
      throw new ApiError(422, "Global FAQs cannot reference a module", "VALIDATION");
    }
    if (nextModuleSlug) {
      const moduleRow = await db.module.findUnique({
        where: { slug: nextModuleSlug },
        select: { id: true },
      });
      if (!moduleRow) {
        throw new ApiError(422, `No module with slug "${nextModuleSlug}"`, "VALIDATION");
      }
    }

    const updated = await db.faq.update({
      where: { id },
      data: {
        ...(body.question !== undefined ? { question: body.question } : {}),
        ...(body.answer !== undefined ? { answer: body.answer } : {}),
        ...(body.moduleSlug !== undefined ? { moduleSlug: body.moduleSlug } : {}),
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Faq",
      entityId: id,
      before: serializeFaq(existing),
      after: serializeFaq(updated),
      ip: clientIp(request),
    });
    revalidateContent(updated.moduleSlug ? ["faqs", "modules"] : ["faqs"]);

    return ok({ faq: serializeFaq(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const existing = await db.faq.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "FAQ not found", "NOT_FOUND");

    await db.faq.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "Faq",
      entityId: id,
      before: serializeFaq(existing),
      ip: clientIp(request),
    });
    revalidateContent(existing.moduleSlug ? ["faqs", "modules"] : ["faqs"]);

    return ok({ deleted: true });
  } catch (err) {
    return handleApiError(err, request);
  }
}
