import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/lib/api-helpers";
import { PageHeader } from "@/components/admin/page-header";
import { ModulesList } from "@/components/admin/modules/modules-list";
import { serializeModule } from "@/lib/module-server";

export const dynamic = "force-dynamic";

/**
 * /admin/content/modules — all modules (both categories, incl. unpublished)
 * ordered by category then order. Rendering is delegated to the client list
 * for search/filter/drag-and-drop interactions.
 */
export default async function ModulesAdminPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  let canWrite = false;
  try {
    // Throws 401/403 unless the signed-in user has content:read.
    const user = await requirePermission("content:read");
    canWrite = can(user.role, "content:write");
  } catch {
    redirect("/admin");
  }

  const [rows, faqCounts] = await Promise.all([
    db.module.findMany({ orderBy: { order: "asc" } }),
    db.faq.groupBy({
      by: ["moduleSlug"],
      where: { scope: "MODULE" },
      _count: { _all: true },
    }),
  ]);
  const counts = new Map<string, number>();
  for (const c of faqCounts) {
    if (c.moduleSlug) counts.set(c.moduleSlug, c._count._all);
  }

  const modules = rows
    .map((r) => serializeModule(r, counts.get(r.slug) ?? 0))
    // CORE modules first (matches the site navigation order)
    .sort((a, b) =>
      a.category === b.category ? a.order - b.order : a.category === "CORE" ? -1 : 1
    );

  return (
    <div className="min-w-0">
      <PageHeader
        title="Modules"
        description="Manage the 9 core solution modules and the additional platform modules shown on the public site."
      />
      <ModulesList modules={modules} canWrite={canWrite} />
    </div>
  );
}
