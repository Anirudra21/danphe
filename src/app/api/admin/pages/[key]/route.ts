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
import { getSectionDef, getPageDef } from "@/lib/page-content";
import { sectionContentSchema } from "@/lib/page-validation";

/**
 * PUT /api/admin/pages/[key] — save one page section (content:write).
 *
 * Body: { content: object, visible?: boolean, order?: int >= 0 }
 * `key` is the full section key ("company.about"); it must exist in the
 * registry. The content payload is validated against the zod schema derived
 * from the registry fields (unknown keys are rejected).
 * Omitted `visible`/`order` keep their stored values.
 */

const bodySchema = z.object({
  content: z.record(z.string(), z.unknown()).optional(),
  visible: z.boolean().optional(),
  order: z.number().int().min(0).optional(),
});

export async function PUT(request: Request, { params }: { params: Promise<{ key: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { key } = await params;

    const sectionDef = getSectionDef(key);
    if (!sectionDef) throw new ApiError(404, "Unknown page section", "NOT_FOUND");
    const pageDef = getPageDef(key.split(".")[0]);

    const body = await parseBody(request, bodySchema);

    const schema = sectionContentSchema(key);
    if (!schema) throw new ApiError(404, "Unknown page section", "NOT_FOUND");
    if (
      body.content === undefined &&
      body.visible === undefined &&
      body.order === undefined
    ) {
      throw new ApiError(422, "Provide content, visible or order to update", "VALIDATION");
    }

    let content: Record<string, unknown> | undefined;
    if (body.content !== undefined) {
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
      content = result.data as Record<string, unknown>;
    }

    const before = await db.pageSection.findUnique({ where: { key } });

    const updated = await db.pageSection.upsert({
      where: { key },
      create: {
        key,
        ...(content !== undefined ? { content: JSON.stringify(content) } : { content: JSON.stringify(sectionDef.defaults) }),
        visible: body.visible ?? true,
        order: body.order ?? before?.order ?? 0,
      },
      update: {
        ...(content !== undefined ? { content: JSON.stringify(content) } : {}),
        ...(body.visible !== undefined ? { visible: body.visible } : {}),
        ...(body.order !== undefined ? { order: body.order } : {}),
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: before ? "UPDATE" : "CREATE",
      entity: "PageSection",
      entityId: updated.id,
      before: before
        ? { key, page: pageDef?.title ?? key, content: before.content, visible: before.visible, order: before.order }
        : undefined,
      after: { key, page: pageDef?.title ?? key, content: updated.content, visible: updated.visible, order: updated.order },
      ip: clientIp(request),
    });
    revalidateContent(["pages"]);

    return ok({
      section: {
        id: updated.id,
        key,
        content: JSON.parse(updated.content) as Record<string, unknown>,
        visible: updated.visible,
        order: updated.order,
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}
