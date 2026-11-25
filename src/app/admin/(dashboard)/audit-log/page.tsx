import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { PageHeader } from "@/components/admin/page-header";
import { AuditLogViewer, type AuditEntry } from "@/components/admin/audit/audit-log-viewer";

export const dynamic = "force-dynamic";

/**
 * /admin/audit-log - immutable audit trail (SUPER_ADMIN only via the proxy +
 * audit:read permission). The API exposes no update/delete endpoints.
 */
export default async function AuditLogPage() {
  let allowed = false;
  try {
    await requirePermission("audit:read");
    allowed = true;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    redirect("/admin");
  }

  const [rows, total, actions, entities] = await Promise.all([
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    db.auditLog.count(),
    db.auditLog.groupBy({ by: ["action"] }).then((g) => g.map((x) => x.action).sort()),
    db.auditLog.groupBy({ by: ["entity"] }).then((g) => g.map((x) => x.entity).sort()),
  ]);

  const entries: AuditEntry[] = rows.map((r) => ({
    id: r.id,
    actorEmail: r.actorEmail,
    action: r.action,
    entity: r.entity,
    entityId: r.entityId,
    before: r.before,
    after: r.after,
    ip: r.ip,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <>
      <PageHeader
        title="Audit Log"
        description="Every change made in the admin, who made it and when. Append-only: entries can never be edited or deleted."
      />
      <AuditLogViewer initialEntries={entries} initialTotal={total} actions={actions} entities={entities} />
    </>
  );
}
