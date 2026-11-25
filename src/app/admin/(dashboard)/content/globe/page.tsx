import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { GlobeManager } from "@/components/admin/globe/globe-manager";
import { serializeMarker } from "@/components/admin/globe/shared";

export const dynamic = "force-dynamic";

/**
 * /admin/content/globe — markers for the homepage globe, with a map picker
 * and inline editing. Requires content:read.
 */
export default async function GlobeAdminPage() {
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

  const rows = await db.globeMarker.findMany({ orderBy: { order: "asc" } });

  return <GlobeManager initialMarkers={rows.map(serializeMarker)} />;
}
