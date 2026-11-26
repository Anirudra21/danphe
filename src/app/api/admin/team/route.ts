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
 * GET  /api/admin/team — all members ordered (content:read)
 * POST /api/admin/team — create (content:write)
 *       { name 2-150, role?<=200, photo?<=1000, active?, order? }
 */

const createSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
  role: z.string().trim().max(200).optional().default(""),
  photo: z.string().trim().max(1000).optional().default(""),
  active: z.boolean().optional().default(true),
});

function serializeTeamMember(m: {
  id: string;
  name: string;
  role: string;
  photo: string;
  order: number;
  active: boolean;
}) {
  return { id: m.id, name: m.name, role: m.role, photo: m.photo, order: m.order, active: m.active };
}

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.teamMember.findMany({ orderBy: { order: "asc" } });
    return ok({ members: rows.map(serializeTeamMember) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, createSchema);

    const last = await db.teamMember.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
    const member = await db.teamMember.create({
      data: {
        name: body.name,
        role: body.role,
        photo: body.photo,
        active: body.active,
        order: (last?.order ?? -1) + 1,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "TeamMember",
      entityId: member.id,
      after: serializeTeamMember(member),
      ip: clientIp(request),
    });
    revalidateContent(["team"]);

    return ok({ member: serializeTeamMember(member) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
