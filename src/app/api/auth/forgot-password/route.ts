import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { sendMail } from "@/lib/email";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";
import { emailConfigured } from "@/lib/email";

const schema = z.object({
  email: z.string().trim().email().max(254),
});

/**
 * Forgot-password request. Always responds 200 (no user enumeration).
 * When email delivery is not configured (local dev), the reset link is
 * returned in the response ONLY so the flow can be completed without SMTP -
 * this never happens once SMTP or Resend is configured.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 422 });
  }

  const ip = clientIp(request);
  const limit = await rateLimit(`forgot-password:${ip}`, 5, 60 * 60);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const origin = request.headers.get("origin") ?? new URL(request.url).origin;
  let devResetUrl: string | undefined;

  try {
    const user = await db.user.findUnique({ where: { email } });
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      await db.passwordResetToken.create({
        data: {
          token,
          userId: user.id,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      const resetUrl = `${origin}/admin/reset-password?token=${token}`;
      const result = await sendMail({
        to: user.email,
        subject: "Reset your Danphe Health admin password",
        text: `Hello ${user.name},\n\nUse the link below to set a new password for the Danphe Health admin dashboard. The link expires in 1 hour.\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      });
      if (!emailConfigured() && result.ok) {
        // Local development affordance (see docstring).
        devResetUrl = resetUrl;
      }
      await writeAudit({
        actorEmail: email,
        action: "PASSWORD_RESET_REQUESTED",
        entity: "User",
        entityId: user.id,
        ip,
      });
    }
  } catch (err) {
    console.error("[forgot-password] failed:", err);
  }

  return NextResponse.json({ ok: true, ...(devResetUrl ? { devResetUrl } : {}) });
}
