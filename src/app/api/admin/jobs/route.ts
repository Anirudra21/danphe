import { z } from "zod";
import { db } from "@/lib/db";
import {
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
 * GET  /api/admin/jobs — all openings ordered (content:read)
 * POST /api/admin/jobs — create (content:write)
 *       { title 2-150, department?<=100, location?<=100, type?<=40,
 *         description?<=3000, email?<=150, active? }
 */

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];

const createSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(150),
  department: z.string().trim().max(100).optional().default(""),
  location: z.string().trim().max(100).optional().default(""),
  type: z.enum(["Full-time", "Part-time", "Contract", "Internship"]).optional().default("Full-time"),
  description: z.string().trim().max(3000).optional().default(""),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .or(z.literal(""))
    .optional()
    .default(""),
  active: z.boolean().optional().default(true),
});

function serialize(j: {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
  email: string;
  order: number;
  active: boolean;
}) {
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

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.jobOpening.findMany({ orderBy: { order: "asc" } });
    return ok({ jobs: rows.map(serialize) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, createSchema);

    const last = await db.jobOpening.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
    const job = await db.jobOpening.create({
      data: {
        title: body.title,
        department: body.department,
        location: body.location,
        type: body.type,
        description: body.description,
        email: body.email,
        active: body.active,
        order: (last?.order ?? -1) + 1,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "JobOpening",
      entityId: job.id,
      after: serialize(job),
      ip: clientIp(request),
    });
    revalidateContent(["jobs"]);

    return ok({ job: serialize(job) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
