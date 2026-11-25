import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { HomepageManager } from "@/components/admin/homepage/homepage-manager";
import type { SectionRow } from "@/components/admin/homepage/shared";

export const dynamic = "force-dynamic";

/**
 * /admin/content/homepage — visibility, order and (for hero/about/cta) content
 * of the homepage sections. Requires content:read.
 */
export default async function HomepageAdminPage() {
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

  const rows = await db.homeSection.findMany({ orderBy: { order: "asc" } });
  const sections: SectionRow[] = rows.map((r) => {
    let content: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(r.content);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        content = parsed as Record<string, unknown>;
      }
    } catch {
      content = {};
    }
    return {
      id: r.id,
      key: r.key,
      content,
      visible: r.visible,
      order: r.order,
      updatedAt: r.updatedAt.toISOString(),
    };
  });

  return <HomepageManager initialSections={sections} />;
}
