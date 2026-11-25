import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRole } from "@/lib/rbac";
import { AdminShell } from "@/components/admin/shell/admin-shell";
import "../admin.css";

/**
 * Layout for the authenticated admin area. Verifies the session AND the
 * database record (so deactivated accounts are ejected immediately).
 */
export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session.user.email) {
    redirect("/admin/login");
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user || !user.active) {
    redirect("/admin/login");
  }

  return (
    <AdminShell
      user={{
        id: user.id,
        email: user.email,
        name: user.name,
        role: isRole(user.role) ? user.role : "SALES",
        mustResetPassword: user.mustResetPassword,
      }}
    >
      {children}
    </AdminShell>
  );
}
