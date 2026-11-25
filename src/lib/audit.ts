import { db } from "@/lib/db";

/**
 * Immutable audit trail. Rows are append-only: the admin API never exposes
 * update/delete endpoints for AuditLog (enforced by convention and reviewed
 * in tests).
 */
export interface AuditInput {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  ip?: string;
}

export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail ?? "",
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        before: input.before === undefined ? null : safeJson(input.before),
        after: input.after === undefined ? null : safeJson(input.after),
        ip: input.ip ?? "",
      },
    });
  } catch (err) {
    // Auditing must never break the business operation; log and continue.
    console.error("[audit] failed to write entry:", err);
  }
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value) ?? "null";
  } catch {
    return JSON.stringify({ unserializable: true });
  }
}
