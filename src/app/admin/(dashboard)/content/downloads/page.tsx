import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { DownloadsManager } from "@/components/admin/downloads/downloads-manager";
import { serializeDownload } from "@/components/admin/downloads/shared";

export const dynamic = "force-dynamic";

/**
 * /admin/content/downloads — brochure and presentation files with version
 * history. Requires content:read (uploads need downloads:write).
 */
export default async function DownloadsAdminPage() {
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

  const rows = await db.download.findMany({
    orderBy: { slug: "asc" },
    include: { versions: { orderBy: { version: "desc" } } },
  });

  return <DownloadsManager initialDownloads={rows.map(serializeDownload)} />;
}
