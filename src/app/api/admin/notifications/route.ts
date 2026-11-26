import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, handleApiError } from "@/lib/api-helpers";
import { can, type Role } from "@/lib/rbac";

/**
 * GET /api/admin/notifications
 * Recent new leads (leads:read) + latest audit entries (audit:read) for the
 * top bar bell. Each section is role-gated: an EDITOR never receives lead
 * volumes, a SALES user never receives the audit feed.
 */
export async function GET() {
  try {
    const user = await requirePermission("dashboard:read");
    const role = user.role as Role;
    const canLeads = can(role, "leads:read");
    const canAudit = can(role, "audit:read");

    const [newDemos, newContacts, newSubscribers, recentDemos, recentAudit] = await Promise.all([
      canLeads
        ? db.demoRequest.count({ where: { status: "NEW" } })
        : Promise.resolve(0),
      canLeads
        ? db.contactMessage.count({ where: { status: "NEW" } })
        : Promise.resolve(0),
      canLeads
        ? db.newsletterSubscriber.count({ where: { status: "NEW" } })
        : Promise.resolve(0),
      canLeads
        ? db.demoRequest.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
            select: { id: true, firstName: true, lastName: true, organization: true, createdAt: true, status: true },
          })
        : Promise.resolve([]),
      canAudit
        ? db.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: 6,
            select: { id: true, actorEmail: true, action: true, entity: true, createdAt: true },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      ok: true,
      unread: { demos: newDemos, contacts: newContacts, subscribers: newSubscribers },
      recent: recentDemos.map((d) => ({
        id: d.id,
        title: `${d.firstName} ${d.lastName} - ${d.organization}`,
        status: d.status,
        createdAt: d.createdAt.toISOString(),
      })),
      audit: recentAudit.map((a) => ({
        id: a.id,
        title: `${a.action} ${a.entity} by ${a.actorEmail}`,
        createdAt: a.createdAt.toISOString(),
      })),
      viewer: user.email,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
