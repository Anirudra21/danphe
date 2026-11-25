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
import { initialsFromName, serializeClient } from "@/components/admin/clients/shared";

/**
 * PUT    /api/admin/clients/[id]  — partial update (content:write)
 *        { name?, logoPath?|null, url?|null, featured?, showInMarquee? }
 *        Initials are recomputed whenever the name changes.
 * DELETE /api/admin/clients/[id]  — remove (content:write)
 */

const updateSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(150).optional(),
    logoPath: z.string().trim().min(1).max(500).nullable().optional(),
    url: z
      .url()
      .refine((v) => v.startsWith("http://") || v.startsWith("https://"), {
        message: "URL must start with http:// or https://",
      })
      .nullable()
      .optional(),
    featured: z.boolean().optional(),
    showInMarquee: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.name !== undefined ||
      v.logoPath !== undefined ||
      v.url !== undefined ||
      v.featured !== undefined ||
      v.showInMarquee !== undefined,
    { message: "Provide at least one field to update" }
  );

type ClientModel = Awaited<ReturnType<typeof db.client.findUniqueOrThrow>>;

function serializeFull(row: ClientModel) {
  return serializeClient(row);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.client.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Client not found", "NOT_FOUND");

    const data: {
      name?: string;
      logoPath?: string | null;
      initials?: string;
      url?: string | null;
      featured?: boolean;
      showInMarquee?: boolean;
    } = {};
    if (body.name !== undefined) {
      data.name = body.name;
      data.initials = initialsFromName(body.name);
    }
    if (body.logoPath !== undefined) data.logoPath = body.logoPath;
    if (body.url !== undefined) data.url = body.url;
    if (body.featured !== undefined) data.featured = body.featured;
    if (body.showInMarquee !== undefined) data.showInMarquee = body.showInMarquee;

    const updated = await db.client.update({ where: { id }, data });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Client",
      entityId: id,
      before: serializeFull(before),
      after: serializeFull(updated),
      ip: clientIp(request),
    });
    revalidateContent(["clients"]);

    return ok({ client: serializeFull(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const before = await db.client.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Client not found", "NOT_FOUND");

    await db.client.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "Client",
      entityId: id,
      before: serializeFull(before),
      ip: clientIp(request),
    });
    revalidateContent(["clients"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
