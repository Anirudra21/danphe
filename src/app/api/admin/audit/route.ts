import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, handleApiError, ApiError } from "@/lib/api-helpers";

/**
 * GET /api/admin/audit?entity=&action=&actor=&search=&from=&to=&page=&pageSize=
 * Immutable audit trail with filters + pagination (audit:read).
 */
export async function GET(request: Request) {
  try {
    await requirePermission("audit:read");
    const params = new URL(request.url).searchParams;

    const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(params.get("pageSize") ?? 25) || 25));
    const entity = params.get("entity")?.trim() ?? "";
    const action = params.get("action")?.trim() ?? "";
    const actor = params.get("actor")?.trim() ?? "";
    const search = params.get("search")?.trim() ?? "";
    const from = params.get("from");
    const to = params.get("to");

    let fromDate: Date | undefined;
    let toDate: Date | undefined;
    if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) fromDate = new Date(`${from}T00:00:00.000Z`);
    if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
      toDate = new Date(`${to}T23:59:59.999Z`);
      if (Number.isNaN(toDate.getTime())) throw new ApiError(422, "Invalid 'to' date");
    }
    if (fromDate && Number.isNaN(fromDate.getTime())) throw new ApiError(422, "Invalid 'from' date");

    const where = {
      ...(entity ? { entity } : {}),
      ...(action ? { action } : {}),
      ...(actor ? { actorEmail: { contains: actor } } : {}),
      ...(fromDate || toDate
        ? { createdAt: { ...(fromDate ? { gte: fromDate } : {}), ...(toDate ? { lte: toDate } : {}) } }
        : {}),
      ...(search
        ? {
            OR: [
              { actorEmail: { contains: search } },
              { entity: { contains: search } },
              { action: { contains: search } },
              { entityId: { contains: search } },
            ],
          }
        : {}),
    };

    const [rows, total, actions, entities] = await Promise.all([
      db.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.auditLog.count({ where }),
      db.auditLog.groupBy({ by: ["action"], _count: { _all: true } }).then((g) => g.map((x) => x.action).sort()),
      db.auditLog.groupBy({ by: ["entity"], _count: { _all: true } }).then((g) => g.map((x) => x.entity).sort()),
    ]);

    return NextResponse.json({
      ok: true,
      entries: rows.map((r) => ({
        id: r.id,
        actorEmail: r.actorEmail,
        action: r.action,
        entity: r.entity,
        entityId: r.entityId,
        before: r.before,
        after: r.after,
        ip: r.ip,
        createdAt: r.createdAt.toISOString(),
      })),
      total,
      page,
      pageSize,
      actions,
      entities,
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}
