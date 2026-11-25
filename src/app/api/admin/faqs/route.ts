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
import { faqCreateSchema } from "@/lib/faqs";
import { serializeFaq } from "@/lib/module-server";

/**
 * GET  /api/admin/faqs?scope=GLOBAL|MODULE&moduleSlug=... — ordered list.
 * POST /api/admin/faqs — create a FAQ; module-scoped FAQs require an existing
 *        moduleSlug. New rows are appended (order = max+1 within their group).
 */

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const params = new URL(request.url).searchParams;
    const scope = params.get("scope");
    const moduleSlug = params.get("moduleSlug");

    if (scope !== null && scope !== "GLOBAL" && scope !== "MODULE") {
      throw new ApiError(422, "scope must be GLOBAL or MODULE", "VALIDATION");
    }

    const where = {
      ...(scope ? { scope } : {}),
      ...(scope === "MODULE" && moduleSlug ? { moduleSlug } : {}),
    };
    const rows = await db.faq.findMany({
      where,
      orderBy: [{ scope: "asc" }, { moduleSlug: "asc" }, { order: "asc" }],
    });
    return ok({ faqs: rows.map(serializeFaq) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const data = await parseBody(request, faqCreateSchema);

    const moduleSlug = data.scope === "MODULE" ? data.moduleSlug : null;
    if (moduleSlug) {
      const moduleRow = await db.module.findUnique({
        where: { slug: moduleSlug },
        select: { id: true },
      });
      if (!moduleRow) {
        throw new ApiError(422, `No module with slug "${moduleSlug}"`, "VALIDATION");
      }
    }

    const last = await db.faq.findFirst({
      where: { scope: data.scope, moduleSlug },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const created = await db.faq.create({
      data: {
        question: data.question,
        answer: data.answer,
        scope: data.scope,
        moduleSlug,
        order: (last?.order ?? -1) + 1,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "Faq",
      entityId: created.id,
      after: serializeFaq(created),
      ip: clientIp(request),
    });
    revalidateContent(moduleSlug ? ["faqs", "modules"] : ["faqs"]);

    return ok({ faq: serializeFaq(created) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
