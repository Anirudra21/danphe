import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/lib/api-helpers";
import { PageHeader } from "@/components/admin/page-header";
import { FaqsManager } from "@/components/admin/faqs/faqs-manager";
import { serializeFaq } from "@/lib/module-server";

export const dynamic = "force-dynamic";

/**
 * /admin/content/faqs — global FAQs (homepage + /faqs page), ordered.
 * Module-scoped FAQs are managed inside each module's editor.
 */
export default async function FaqsAdminPage() {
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

  const rows = await db.faq.findMany({
    where: { scope: "GLOBAL" },
    orderBy: { order: "asc" },
  });

  return (
    <div className="min-w-0">
      <PageHeader
        title="FAQs"
        description="Global questions shown on the homepage and the FAQs page. Drag to reorder."
      />
      <FaqsManager faqs={rows.map(serializeFaq)} canWrite={canWrite} />
    </div>
  );
}
