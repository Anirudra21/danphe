import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { ClientsManager } from "@/components/admin/clients/clients-manager";
import { serializeClient } from "@/components/admin/clients/shared";

export const dynamic = "force-dynamic";

/**
 * /admin/content/clients — manage the public client list (order, logos,
 * featured flag and marquee visibility). Requires content:read.
 */
export default async function ClientsAdminPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  let allowed = false;
  try {
    await requirePermission("content:read");
    allowed = true;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    redirect("/admin");
  }

  const rows = await db.client.findMany({ orderBy: { order: "asc" } });

  return <ClientsManager initialClients={rows.map(serializeClient)} />;
}
