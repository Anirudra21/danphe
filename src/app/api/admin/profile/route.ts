import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { ApiError, assertSameOrigin, handleApiError, ok, parseBody } from "@/lib/api-helpers";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be 100 characters or fewer"),
});

/**
 * PATCH /api/admin/profile - the signed-in user updates their OWN display name.
 * Any authenticated (active) user is allowed; no permission is required beyond
 * having a session, and the update is always scoped to the session user id.
 */
export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);

    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId) {
      throw new ApiError(401, "Authentication required", "UNAUTHENTICATED");
    }

    const { name } = await parseBody(request, schema);

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user || !user.active) {
      throw new ApiError(401, "Account unavailable", "INACTIVE");
    }

    if (name === user.name) {
      return ok();
    }

    await db.user.update({
      where: { id: user.id },
      data: { name },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "User",
      entityId: user.id,
      before: { name: user.name },
      after: { name },
    });

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}

/** Method guard: only PATCH is supported on this resource. */
export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed. Use PATCH.", code: "METHOD" },
    { status: 405 }
  );
}
