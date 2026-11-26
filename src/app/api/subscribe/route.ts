import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { notifySalesInbox } from "@/lib/email";
import { writeAudit } from "@/lib/audit";

const subscribeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(254),
});

/**
 * POST /api/subscribe — newsletter signup from the public site.
 * Persists to SQLite (NewsletterSubscriber), rate-limits per IP, notifies the
 * sales inbox and writes an audit entry so the lead shows up in /admin/leads.
 * Idempotent: re-subscribing an known email returns 200 without a new row.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = subscribeSchema.safeParse(payload);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
      { status: 422 }
    );
  }

  const email = result.data.email.toLowerCase();
  const ip = clientIp(request);

  const rl = await rateLimit(`api:subscribe:${ip}`, 5, 600);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const existing = await db.newsletterSubscriber.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { ok: true, id: existing.id, createdAt: existing.createdAt.toISOString(), already: true },
        { status: 200 }
      );
    }

    const created = await db.newsletterSubscriber.create({
      data: { email, status: "NEW", source: "web" },
    });

    await writeAudit({
      actorEmail: "website form",
      action: "CREATE",
      entity: "NewsletterSubscriber",
      entityId: created.id,
      after: { email: created.email, status: created.status, source: created.source },
      ip,
    });

    // Fire-and-forget: logs instead of sending when no SMTP/Resend is set.
    await notifySalesInbox(
      `New newsletter subscription: ${email}`,
      `A new visitor subscribed with the email ${email}.`
    );

    return NextResponse.json(
      { ok: true, id: created.id, createdAt: created.createdAt.toISOString() },
      { status: 201 }
    );
  } catch (err) {
    console.error("[subscribe] failed to persist:", err);
    return NextResponse.json(
      { error: "We could not save your subscription right now. Please try again." },
      { status: 500 }
    );
  }
}
