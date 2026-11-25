import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePermission, handleApiError } from "@/lib/api-helpers";

/**
 * GET /api/admin/notifications
 * Recent new leads + latest audit entries for the top bar bell.
 */
export async function GET() {
  try {
    const user = await requirePermission("dashboard:read");

    const [newDemos, newContacts, newSubscribers, recentDemos, recentAudit] = await Promise.all([
      db.demoRequest.count({ where: { status: "NEW" } }),
      db.contactMessage.count({ where: { status: "NEW" } }),
      db.newsletterSubscriber.count({ where: { status: "NEW" } }),
      db.demoRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, firstName: true, lastName: true, organization: true, createdAt: true, status: true },
      }),
      db.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, actorEmail: true, action: true, entity: true, createdAt: true },
      }),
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
