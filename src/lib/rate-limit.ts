import { db } from "@/lib/db";

/**
 * Serverless-friendly rate limiting backed by the RateLimitEvent table
 * (works on every instance - no in-memory state). Every consumed request
 * inserts one row; rows older than 24h are opportunistically pruned.
 */
export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  /** Seconds until the window resets (only meaningful when ok === false) */
  retryAfterSec: number;
}

export async function rateLimit(
  key: string,
  limit: number,
  windowSec: number
): Promise<RateLimitResult> {
  const since = new Date(Date.now() - windowSec * 1000);
  try {
    const [counted] = await db.rateLimitEvent
      .count({ where: { key, createdAt: { gte: since } } })
      .then((c: number) => [c] as const);

    if (counted >= limit) {
      // When did the oldest event inside the window happen?
      const oldest = await db.rateLimitEvent.findFirst({
        where: { key, createdAt: { gte: since } },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
      });
      const retryAfterSec = oldest
        ? Math.max(1, Math.ceil((oldest.createdAt.getTime() + windowSec * 1000 - Date.now()) / 1000))
        : windowSec;
      return { ok: false, remaining: 0, retryAfterSec };
    }

    await db.rateLimitEvent.create({ data: { key } });

    // Opportunistic cleanup (~1% of calls) keeps the table small.
    if (Math.random() < 0.01) {
      await db.rateLimitEvent.deleteMany({
        where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      });
    }

    return { ok: true, remaining: Math.max(0, limit - counted - 1), retryAfterSec: 0 };
  } catch (err) {
    // If the rate limiter itself is down, fail open (public forms keep
    // working) - the operation is still validated by zod elsewhere.
    console.error("[rate-limit] backend unavailable, failing open:", err);
    return { ok: true, remaining: limit, retryAfterSec: 0 };
  }
}

/** Best-effort client IP from standard proxy headers. */
export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
