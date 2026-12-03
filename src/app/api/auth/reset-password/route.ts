import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { runD1Batch } from "@/lib/d1-batch";
import { writeAudit } from "@/lib/audit";
import { clientIp } from "@/lib/rate-limit";

const schema = z.object({
  token: z.string().trim().min(20).max(128),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 422 }
    );
  }

  const ip = clientIp(request);
  try {
    const record = await db.passwordResetToken.findUnique({
      where: { token: parsed.data.token },
    });

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "This reset link is invalid or has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({ where: { id: record.userId } });
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const updatedAt = new Date().toISOString();
    await runD1Batch([
      {
        sql: 'UPDATE "User" SET "passwordHash" = ?, "mustResetPassword" = 0, "updatedAt" = ? WHERE "id" = ?',
        params: [passwordHash, updatedAt, record.userId],
      },
      {
        sql: 'UPDATE "PasswordResetToken" SET "usedAt" = ? WHERE "id" = ?',
        params: [updatedAt, record.id],
      },
    ]);

    // Clear failed-login attempts so the fresh password is not locked out.
    if (user) {
      await db.loginAttempt
        .deleteMany({ where: { email: user.email, success: false } })
        .catch(() => null);
    }

    await writeAudit({
      actorId: record.userId,
      action: "PASSWORD_RESET",
      entity: "User",
      entityId: record.userId,
      ip,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[reset-password] failed:", err);
    return NextResponse.json({ error: "Could not reset the password." }, { status: 500 });
  }
}
