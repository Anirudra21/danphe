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
 * PUT    /api/admin/team/[id] — update (content:write)
 *        { name?, role?, photo?, active?, order? }
 * DELETE /api/admin/team/[id] — remove (content:write)
 */

const updateSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(150).optional(),
    role: z.string().trim().max(200).nullable().optional(),
    photo: z.string().trim().max(1000).nullable().optional(),
    active: z.boolean().optional(),
    order: z.number().int().min(0).optional(),
  })
  .refine(
    (v) => v.name !== undefined || v.role !== undefined || v.photo !== undefined || v.active !== undefined || v.order !== undefined,
    { message: "Provide at least one field to update" }
  );

type Member = {
  id: string;
  name: string;
  role: string;
  photo: string;
  order: number;
  active: boolean;
};

function serialize(m: Member) {
  return { id: m.id, name: m.name, role: m.role, photo: m.photo, order: m.order, active: m.active };
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.teamMember.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Team member not found", "NOT_FOUND");

    const data: { name?: string; role?: string; photo?: string; active?: boolean; order?: number } = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.role !== undefined) data.role = body.role ?? "";
    if (body.photo !== undefined) data.photo = body.photo ?? "";
    if (body.active !== undefined) data.active = body.active;
    if (body.order !== undefined) data.order = body.order;

    const updated = await db.teamMember.update({ where: { id }, data });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "TeamMember",
      entityId: id,
      before: serialize(before),
      after: serialize(updated),
      ip: clientIp(request),
    });
    revalidateContent(["team"]);

    return ok({ member: serialize(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const before = await db.teamMember.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Team member not found", "NOT_FOUND");

    await db.teamMember.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "TeamMember",
      entityId: id,
      before: serialize(before),
      ip: clientIp(request),
    });
    revalidateContent(["team"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
