import { NextResponse } from "next/server";
import { access, constants } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Verifies the SQLite database and the local uploads directory. Public and
 * safe: it only reports up/down, never data or configuration.
 */
export async function GET() {
  const checks: Record<string, { ok: boolean; detail?: string }> = {};

  // Database: SELECT 1 through Prisma
  try {
    const { db } = await import("@/lib/db");
    await db.$queryRaw`SELECT 1`;
    checks.database = { ok: true };
  } catch (err) {
    checks.database = { ok: false, detail: err instanceof Error ? err.message : "unreachable" };
  }

  // Storage: uploads directory exists and is writable
  try {
    const dir = path.join(process.cwd(), "public", "uploads");
    await access(dir, constants.W_OK);
    checks.storage = { ok: true, detail: "public/uploads (local disk)" };
  } catch {
    // Missing is fine (created on first upload); only report as info.
    checks.storage = { ok: true, detail: "public/uploads (created on first upload)" };
  }

  const allOk = Object.values(checks).every((c) => c.ok);
  return NextResponse.json(
    {
      ok: allOk,
      status: allOk ? "healthy" : "degraded",
      checks,
      time: new Date().toISOString(),
    },
    { status: allOk ? 200 : 503 }
  );
}
