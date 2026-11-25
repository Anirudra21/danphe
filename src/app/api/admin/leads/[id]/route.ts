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
import {
  findLeadById,
  leadNoteType,
  leadTypeEntity,
  serializeContact,
  serializeDemo,
  serializeFound,
  serializeNewsletter,
} from "@/lib/leads";
import { LEAD_STATUSES, type LeadRow } from "@/components/admin/leads/shared";

/**
 * GET    /api/admin/leads/[id]?type=demo|contact|newsletter
 *        Lead + its notes (asc). Type param is optional — the lead is looked
 *        up in all three tables when omitted.
 * PATCH  /api/admin/leads/[id]   { status?, assigneeId? }     (leads:write)
 * DELETE /api/admin/leads/[id]                                (leads:write)
 * POST   /api/admin/leads/[id]   { body }   add an internal note (leads:write)
 */

const patchSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  assigneeId: z.string().min(1).nullable().optional(),
});

const noteSchema = z.object({
  body: z.string().trim().min(1, "Note cannot be empty").max(2000, "Notes are limited to 2000 characters"),
});

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePermission("leads:read");
    const { id } = await params;
    const type = new URL(request.url).searchParams.get("type");

    const found = await findLeadById(id, type);
    if (!found) throw new ApiError(404, "Lead not found", "NOT_FOUND");

    const notes = await db.leadNote.findMany({
      where: { leadType: leadNoteType(found.type), leadId: id },
      orderBy: { createdAt: "asc" },
    });

    return ok({
      type: found.type,
      lead: serializeFound(found),
      notes: notes.map((n) => ({
        id: n.id,
        authorId: n.authorId,
        authorEmail: n.authorEmail,
        body: n.body,
        createdAt: n.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("leads:write");
    const { id } = await params;
    const body = await parseBody(request, patchSchema);

    if (body.status === undefined && body.assigneeId === undefined) {
      throw new ApiError(422, "Provide a status or an assigneeId", "VALIDATION");
    }

    const type = new URL(request.url).searchParams.get("type");
    const found = await findLeadById(id, type);
    if (!found) throw new ApiError(404, "Lead not found", "NOT_FOUND");

    if (found.type === "newsletter" && body.assigneeId !== undefined) {
      throw new ApiError(422, "Newsletter subscribers cannot be assigned to a user", "VALIDATION");
    }
    if (body.assigneeId) {
      const assignee = await db.user.findUnique({
        where: { id: body.assigneeId },
        select: { id: true, active: true },
      });
      if (!assignee || !assignee.active) {
        throw new ApiError(422, "Unknown assignee", "VALIDATION");
      }
    }

    const before = serializeFound(found);
    const data = {
      ...(body.status !== undefined ? { status: body.status } : {}),
      ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId } : {}),
    };

    let updated: LeadRow;
    if (found.type === "demo") {
      updated = serializeDemo(
        await db.demoRequest.update({
          where: { id },
          data,
          include: { assignee: { select: { id: true, name: true } } },
        })
      );
    } else if (found.type === "contact") {
      updated = serializeContact(
        await db.contactMessage.update({
          where: { id },
          data,
          include: { assignee: { select: { id: true, name: true } } },
        })
      );
    } else {
      updated = serializeNewsletter(
        await db.newsletterSubscriber.update({ where: { id }, data })
      );
    }

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: leadTypeEntity(found.type),
      entityId: id,
      before: { status: before.status, assigneeId: before.assigneeId ?? null },
      after: { status: updated.status, assigneeId: updated.assigneeId ?? null },
      ip: clientIp(request),
    });

    return ok({ lead: updated });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("leads:write");
    const { id } = await params;
    const type = new URL(request.url).searchParams.get("type");

    const found = await findLeadById(id, type);
    if (!found) throw new ApiError(404, "Lead not found", "NOT_FOUND");

    await db.leadNote.deleteMany({
      where: { leadType: leadNoteType(found.type), leadId: id },
    });
    if (found.type === "demo") {
      await db.demoRequest.delete({ where: { id } });
    } else if (found.type === "contact") {
      await db.contactMessage.delete({ where: { id } });
    } else {
      await db.newsletterSubscriber.delete({ where: { id } });
    }

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: leadTypeEntity(found.type),
      entityId: id,
      before: {
        email: found.lead.email,
        status: found.lead.status,
        assigneeId: found.type === "newsletter" ? null : found.lead.assigneeId,
      },
      ip: clientIp(request),
    });

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}

/** POST /api/admin/leads/[id] — attach an internal note to the lead. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("leads:write");
    const { id } = await params;
    const body = await parseBody(request, noteSchema);

    const type = new URL(request.url).searchParams.get("type");
    const found = await findLeadById(id, type);
    if (!found) throw new ApiError(404, "Lead not found", "NOT_FOUND");

    const note = await db.leadNote.create({
      data: {
        leadType: leadNoteType(found.type),
        leadId: id,
        authorId: user.id,
        authorEmail: user.email,
        body: body.body,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "LeadNote",
      entityId: note.id,
      after: { leadType: note.leadType, leadId: note.leadId },
      ip: clientIp(request),
    });

    return ok(
      {
        note: {
          id: note.id,
          authorId: note.authorId,
          authorEmail: note.authorEmail,
          body: note.body,
          createdAt: note.createdAt.toISOString(),
        },
      },
      201
    );
  } catch (err) {
    return handleApiError(err, request);
  }
}
