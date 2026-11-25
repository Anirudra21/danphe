import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { PageHeader } from "@/components/admin/page-header";
import { UsersManager, type AdminUserRow, type CurrentUser } from "@/components/admin/users/users-manager";

export const dynamic = "force-dynamic";

/**
 * /admin/users - users & roles management (SUPER_ADMIN only via the proxy +
 * users:read/write permission checks).
 */
export default async function UsersAdminPage() {
  let viewer: CurrentUser | null = null;
  try {
    viewer = (await requirePermission("users:read")) as CurrentUser;
  } catch {
    redirect("/admin");
  }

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
  const users: AdminUserRow[] = rows.map((u) => ({
    ...u,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <>
      <PageHeader
        title="Users &amp; Roles"
        description="Invite teammates, change roles, deactivate accounts and force password resets."
      />
      <UsersManager initialUsers={users} viewer={{ id: viewer.id, email: viewer.email }} />
    </>
  );
}
