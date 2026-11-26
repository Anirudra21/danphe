import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { requirePermission, handleApiError, assertSameOrigin, parseBody, ApiError } from "@/lib/api-helpers";
import { clientIp } from "@/lib/rate-limit";
import { ROLES, type Role } from "@/lib/rbac";

/**
 * PATCH /api/admin/users/[id]  (users:write)
 * Role change, activate/deactivate, force password reset, rename.
 *
 * Guards:
 *  - you cannot deactivate or demote yourself
 *  - the last active SUPER_ADMIN cannot be deactivated or demoted
 */
const patchSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    role: z.enum(["SUPER_ADMIN", "EDITOR", "SALES"]).optional(),
    active: z.boolean().optional(),
    mustResetPassword: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const actor = await requirePermission("users:write");
    const { id } = await params;
    const input = await parseBody(request, patchSchema);

    const before = await db.user.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "User not found");

    if (before.id === actor.id) {
      if (input.active === false) throw new ApiError(400, "You cannot deactivate your own account");
      if (input.role && input.role !== "SUPER_ADMIN") {
        throw new ApiError(400, "Super Admins cannot demote themselves");
      }
    }

    if (
      before.role === "SUPER_ADMIN" &&
      before.active &&
      ((input.active === false) || (input.role && input.role !== "SUPER_ADMIN"))
    ) {
      const otherAdmins = await db.user.count({
        where: { role: "SUPER_ADMIN", active: true, NOT: { id } },
      });
      if (otherAdmins === 0) {
        throw new ApiError(400, "This is the last active Super Admin - promote another one first");
      }
    }

    const after = await db.user.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
        ...(input.mustResetPassword !== undefined ? { mustResetPassword: input.mustResetPassword } : {}),
      },
    });

    await writeAudit({
      actorId: actor.id,
      actorEmail: actor.email,
      action: "UPDATE",
      entity: "User",
      entityId: id,
      before: { name: before.name, role: before.role, active: before.active, mustResetPassword: before.mustResetPassword },
      after: { name: after.name, role: after.role, active: after.active, mustResetPassword: after.mustResetPassword },
      ip: clientIp(request),
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: after.id,
        email: after.email,
        name: after.name,
        role: after.role,
        active: after.active,
        mustResetPassword: after.mustResetPassword,
        invitedBy: after.invitedBy,
        lastLoginAt: after.lastLoginAt?.toISOString() ?? null,
        createdAt: after.createdAt.toISOString(),
      },
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requirePermission("users:read");
    const { id } = await params;
    const user = await db.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true, active: true, mustResetPassword: true, invitedBy: true, lastLoginAt: true, createdAt: true },
    });
    if (!user) throw new ApiError(404, "User not found");
    return NextResponse.json({
      ok: true,
      user: { ...user, lastLoginAt: user.lastLoginAt?.toISOString() ?? null, createdAt: user.createdAt.toISOString() },
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}

// Guard against accidental role string mistakes in future edits.
void ROLES;
