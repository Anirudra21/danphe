import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { notifySalesInbox } from "@/lib/email";
import { writeAudit } from "@/lib/audit";

const contactSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  phone: z.string().trim().min(5, "A valid phone number is required").max(30),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
});

/**
 * POST /api/contact — contact form on the public site.
 * Persists to SQLite (ContactMessage), rate-limits per IP, notifies the sales
 * inbox and writes an audit entry so the lead shows up in /admin/leads.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = contactSchema.safeParse(payload);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
      { status: 422 }
    );
  }

  const ip = clientIp(request);

  const rl = await rateLimit(`api:contact:${ip}`, 5, 600);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const created = await db.contactMessage.create({
      data: {
        firstName: result.data.firstName,
        lastName: result.data.lastName,
        email: result.data.email.toLowerCase(),
        phone: result.data.phone,
        message: result.data.message,
        status: "NEW",
        source: "web",
      },
    });

    await writeAudit({
      actorEmail: "website form",
      action: "CREATE",
      entity: "ContactMessage",
      entityId: created.id,
      after: {
        firstName: created.firstName,
        lastName: created.lastName,
        email: created.email,
        status: created.status,
        source: created.source,
      },
      ip,
    });

    await notifySalesInbox(
      `New contact message from ${result.data.firstName} ${result.data.lastName}`,
      `Name: ${result.data.firstName} ${result.data.lastName}\nEmail: ${result.data.email}\nPhone: ${result.data.phone}\n\n${result.data.message}`,
      result.data.email
    );

    return NextResponse.json(
      { ok: true, id: created.id, createdAt: created.createdAt.toISOString() },
      { status: 201 }
    );
  } catch (err) {
    console.error("[contact] failed to persist:", err);
    return NextResponse.json(
      { error: "We could not send your message right now. Please try again." },
      { status: 500 }
    );
  }
}
