import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { notifySalesInbox } from "@/lib/email";
import { writeAudit } from "@/lib/audit";

const demoSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(254),
  phone: z.string().trim().min(5, "A valid phone number is required").max(30),
  country: z.string().trim().min(1, "Country is required").max(100),
  address: z.string().trim().min(3, "Address is required").max(300),
  organization: z.string().trim().min(2, "Organization name is required").max(200),
  institutionSize: z.string().trim().max(50).optional(),
  hospitalType: z.string().trim().min(1, "Hospital type is required").max(100),
  message: z.string().trim().max(5000).optional(),
});

/**
 * POST /api/demo — demo request form on the public site.
 * Persists to SQLite (DemoRequest), rate-limits per IP, notifies the sales
 * inbox and writes an audit entry so the lead shows up in /admin/leads.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = demoSchema.safeParse(payload);
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues.map((i) => ({ path: i.path, message: i.message })) },
      { status: 422 }
    );
  }

  const ip = clientIp(request);

  const rl = await rateLimit(`api:demo:${ip}`, 5, 3600);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const created = await db.demoRequest.create({
      data: {
        firstName: result.data.firstName,
        lastName: result.data.lastName,
        email: result.data.email.toLowerCase(),
        phone: result.data.phone,
        country: result.data.country,
        address: result.data.address,
        organization: result.data.organization,
        institutionSize: result.data.institutionSize ?? "",
        hospitalType: result.data.hospitalType,
        message: result.data.message ?? "",
        status: "NEW",
        source: "web",
      },
    });

    await writeAudit({
      actorEmail: "website form",
      action: "CREATE",
      entity: "DemoRequest",
      entityId: created.id,
      after: {
        firstName: created.firstName,
        lastName: created.lastName,
        email: created.email,
        organization: created.organization,
        status: created.status,
        source: created.source,
      },
      ip,
    });

    await notifySalesInbox(
      `New demo request from ${result.data.organization}`,
      `Name: ${result.data.firstName} ${result.data.lastName}\nEmail: ${result.data.email}\nPhone: ${result.data.phone}\nCountry: ${result.data.country}\nAddress: ${result.data.address}\nOrganization: ${result.data.organization}\nInstitution size: ${result.data.institutionSize || "N/A"}\nHospital type: ${result.data.hospitalType}\n\n${result.data.message || ""}`,
      result.data.email
    );

    return NextResponse.json(
      { ok: true, id: created.id, createdAt: created.createdAt.toISOString() },
      { status: 201 }
    );
  } catch (err) {
    console.error("[demo] failed to persist:", err);
    return NextResponse.json(
      { error: "We could not submit your request right now. Please try again." },
      { status: 500 }
    );
  }
}
