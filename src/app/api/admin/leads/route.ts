import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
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
  buildContactWhere,
  buildDemoWhere,
  buildNewsletterWhere,
  leadNoteType,
  leadOrderBy,
  leadTypeEntity,
  parseLeadListParams,
  serializeContact,
  serializeDemo,
  serializeNewsletter,
} from "@/lib/leads";
import { LEAD_STATUSES } from "@/components/admin/leads/shared";

/**
 * GET  /api/admin/leads?type=demo|contact|newsletter
 * Paginated, filterable, sortable lead list (leads:read).
 *
 * PATCH /api/admin/leads  { type, ids[], status? | assigneeId? | action: "delete" }
 * Bulk update/delete with notes cleanup and one audit entry (leads:write).
 */

const bulkSchema = z.object({
  type: z.enum(["demo", "contact", "newsletter"]),
  ids: z.array(z.string().min(1)).min(1, "At least one lead id is required").max(200, "At most 200 leads per bulk action"),
  status: z.enum(LEAD_STATUSES).optional(),
  assigneeId: z.string().min(1).nullable().optional(),
  action: z.literal("delete").optional(),
});

export async function GET(request: Request) {
  try {
    await requirePermission("leads:read");
    const params = parseLeadListParams(new URL(request.url).searchParams);
    const skip = (params.page - 1) * params.pageSize;
    const take = params.pageSize;

    if (params.type === "demo") {
      const where = buildDemoWhere(params);
      const [total, leads] = await Promise.all([
        db.demoRequest.count({ where }),
        db.demoRequest.findMany({
          where,
          orderBy: leadOrderBy(params.type, params.sort, params.order) as unknown as Prisma.DemoRequestOrderByWithRelationInput[],
          skip,
          take,
          include: { assignee: { select: { id: true, name: true } } },
        }),
      ]);
      return ok({
        total,
        page: params.page,
        pageSize: params.pageSize,
        leads: leads.map(serializeDemo),
      });
    }

    if (params.type === "contact") {
      const where = buildContactWhere(params);
      const [total, leads] = await Promise.all([
        db.contactMessage.count({ where }),
        db.contactMessage.findMany({
          where,
          orderBy: leadOrderBy(params.type, params.sort, params.order) as unknown as Prisma.ContactMessageOrderByWithRelationInput[],
          skip,
          take,
          include: { assignee: { select: { id: true, name: true } } },
        }),
      ]);
      return ok({
        total,
        page: params.page,
        pageSize: params.pageSize,
        leads: leads.map(serializeContact),
      });
    }

    const where = buildNewsletterWhere(params);
    const [total, leads] = await Promise.all([
      db.newsletterSubscriber.count({ where }),
      db.newsletterSubscriber.findMany({
        where,
        orderBy: leadOrderBy(params.type, params.sort, params.order) as unknown as Prisma.NewsletterSubscriberOrderByWithRelationInput[],
        skip,
        take,
      }),
    ]);
    return ok({
      total,
      page: params.page,
      pageSize: params.pageSize,
      leads: leads.map(serializeNewsletter),
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("leads:write");
    const body = await parseBody(request, bulkSchema);
    const { type, ids } = body;

    if (body.action !== "delete" && body.status === undefined && body.assigneeId === undefined) {
      throw new ApiError(422, "Provide a status, an assigneeId, or action=delete", "VALIDATION");
    }
    if (type === "newsletter" && body.assigneeId !== undefined) {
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

    let affected = 0;
    const action = body.action === "delete" ? "DELETE" : "UPDATE";

    if (body.action === "delete") {
      // Notes have no hard FK — clean them up before removing the leads.
      await db.leadNote.deleteMany({
        where: { leadType: leadNoteType(type), leadId: { in: ids } },
      });
      if (type === "demo") {
        affected = (await db.demoRequest.deleteMany({ where: { id: { in: ids } } })).count;
      } else if (type === "contact") {
        affected = (await db.contactMessage.deleteMany({ where: { id: { in: ids } } })).count;
      } else {
        affected = (await db.newsletterSubscriber.deleteMany({ where: { id: { in: ids } } })).count;
      }
    } else {
      const data = {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId } : {}),
      };
      if (type === "demo") {
        affected = (await db.demoRequest.updateMany({ where: { id: { in: ids } }, data })).count;
      } else if (type === "contact") {
        affected = (await db.contactMessage.updateMany({ where: { id: { in: ids } }, data })).count;
      } else {
        affected = (await db.newsletterSubscriber.updateMany({ where: { id: { in: ids } }, data })).count;
      }
    }

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action,
      entity: leadTypeEntity(type),
      after: { count: affected, ids: ids.slice(0, 20) },
      ip: clientIp(request),
    });

    return ok({ affected });
  } catch (err) {
    return handleApiError(err, request);
  }
}
