import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { assertSameOrigin } from "@/lib/api-helpers";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(200),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200)
    .regex(/[A-Za-z]/, "Password must contain a letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

/** Change the signed-in user's own password. */
export async function POST(request: Request) {
  assertSameOrigin(request); // CSRF guard — must run first
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // Throttle attempts so the current password cannot be brute-forced.
  const ip = clientIp(request);
  const limit = await rateLimit(`change-password:${session.user.id}`, 10, 600);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Try again in a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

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

  try {
    const user = await db.user.findUnique({ where: { id: session.user.id } });
    if (!user || !user.active) {
      return NextResponse.json({ error: "Account unavailable" }, { status: 401 });
    }

    const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "The current password is incorrect." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await db.user.update({
      where: { id: user.id },
      data: { passwordHash, mustResetPassword: false },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "PASSWORD_CHANGED",
      entity: "User",
      entityId: user.id,
      ip,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[change-password] failed:", err);
    return NextResponse.json({ error: "Could not change the password." }, { status: 500 });
  }
}
