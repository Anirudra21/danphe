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
 * PUT    /api/admin/jobs/[id] — update (content:write)
 *        { title?, department?, location?, type?, description?, email?, active?, order? }
 * DELETE /api/admin/jobs/[id] — remove (content:write)
 */

const updateSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(150).optional(),
    department: z.string().trim().max(100).nullable().optional(),
    location: z.string().trim().max(100).nullable().optional(),
    type: z.enum(["Full-time", "Part-time", "Contract", "Internship"]).optional(),
    description: z.string().trim().max(3000).nullable().optional(),
    email: z
      .string()
      .trim()
      .email("Invalid email address")
      .or(z.literal(""))
      .nullable()
      .optional(),
    active: z.boolean().optional(),
    order: z.number().int().min(0).optional(),
  })
  .refine(
    (v) =>
      v.title !== undefined ||
      v.department !== undefined ||
      v.location !== undefined ||
      v.type !== undefined ||
      v.description !== undefined ||
      v.email !== undefined ||
      v.active !== undefined ||
      v.order !== undefined,
    { message: "Provide at least one field to update" }
  );

type Job = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
  email: string;
  order: number;
  active: boolean;
};

function serialize(j: Job) {
  return {
    id: j.id,
    title: j.title,
    department: j.department,
    location: j.location,
    type: j.type,
    description: j.description,
    email: j.email,
    order: j.order,
    active: j.active,
  };
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.jobOpening.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Job opening not found", "NOT_FOUND");

    const data: {
      title?: string;
      department?: string;
      location?: string;
      type?: string;
      description?: string;
      email?: string;
      active?: boolean;
      order?: number;
    } = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.department !== undefined) data.department = body.department ?? "";
    if (body.location !== undefined) data.location = body.location ?? "";
    if (body.type !== undefined) data.type = body.type;
    if (body.description !== undefined) data.description = body.description ?? "";
    if (body.email !== undefined) data.email = body.email ?? "";
    if (body.active !== undefined) data.active = body.active;
    if (body.order !== undefined) data.order = body.order;

    const updated = await db.jobOpening.update({ where: { id }, data });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "JobOpening",
      entityId: id,
      before: serialize(before),
      after: serialize(updated),
      ip: clientIp(request),
    });
    revalidateContent(["jobs"]);

    return ok({ job: serialize(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const before = await db.jobOpening.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "Job opening not found", "NOT_FOUND");

    await db.jobOpening.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "JobOpening",
      entityId: id,
      before: serialize(before),
      ip: clientIp(request),
    });
    revalidateContent(["jobs"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
