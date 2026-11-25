import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { sendMail, emailConfigured } from "@/lib/email";
import { requirePermission, handleApiError, assertSameOrigin, parseBody, ApiError } from "@/lib/api-helpers";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/rbac";

/**
 * GET  /api/admin/users  (users:read)  - list admin users
 * POST /api/admin/users  (users:write)  - invite a new user
 */

function generateTempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let pwd = "Danphe-";
  const bytes = crypto.randomBytes(10);
  for (let i = 0; i < 10; i++) pwd += alphabet[bytes[i]! % alphabet.length];
  return pwd;
}

export async function GET() {
  try {
    await requirePermission("users:read");
    const rows = await db.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        active: true,
        mustResetPassword: true,
        invitedBy: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });
    return NextResponse.json({
      ok: true,
      users: rows.map((u) => ({ ...u, lastLoginAt: u.lastLoginAt?.toISOString() ?? null, createdAt: u.createdAt.toISOString() })),
      counts: {
        total: rows.length,
        active: rows.filter((r) => r.active).length,
        byRole: ROLES.map((role) => ({ role, label: ROLE_LABELS[role], count: rows.filter((r) => r.role === role).length })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Must be a valid email").max(200),
  name: z.string().trim().min(2, "Name is too short").max(100),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "SALES"]),
  password: z
    .string()
    .trim()
    .min(10, "Password must be at least 10 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password needs at least one letter")
    .regex(/[0-9]/, "Password needs at least one number")
    .optional(),
  notify: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const actor = await requirePermission("users:write");

    const limited = await rateLimit(`users:invite:${actor.id}`, 20, 3600);
    if (!limited.ok) {
      return NextResponse.json({ error: "Too many invites, try again later", code: "RATE_LIMITED" }, { status: 429 });
    }

    const input = await parseBody(request, inviteSchema);

    const existing = await db.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ApiError(409, "A user with this email already exists", "EMAIL_TAKEN");
    }

    const tempPassword = input.password ?? generateTempPassword();
    const user = await db.user.create({
      data: {
        email: input.email,
        name: input.name,
        role: input.role as Role,
        passwordHash: await bcrypt.hash(tempPassword, 12),
        active: true,
        mustResetPassword: true,
        invitedBy: actor.email,
      },
    });

    // Best-effort invite email (only when a transport is configured).
    let emailed = false;
    if (input.notify !== false && emailConfigured()) {
      const result = await sendMail({
        to: input.email,
        subject: "Your Danphe Health admin account",
        text: `Hello ${input.name},\n\nYou have been invited to the Danphe Health admin console as ${ROLE_LABELS[input.role as Role]}.\n\nSign in at ${process.env.NEXTAUTH_URL ?? ""}/admin/login\nEmail: ${input.email}\nTemporary password: ${tempPassword}\n\nYou will be asked to set a new password on first sign-in.`,
      });
      emailed = result.ok;
    }

    await writeAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "CREATE",
      entity: "User",
      entityId: user.id,
      ip: clientIp(request),
      after: { email: user.email, name: user.name, role: user.role, notified: emailed },
    });

    return NextResponse.json(
      {
        ok: true,
        user: { id: user.id, email: user.email, name: user.name, role: user.role, active: user.active, mustResetPassword: user.mustResetPassword, invitedBy: user.invitedBy, lastLoginAt: null, createdAt: user.createdAt.toISOString() },
        // Shown exactly once in the UI; never stored in plaintext.
        tempPassword,
        emailed,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, request);
  }
}
