import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { PageHeader } from "@/components/admin/page-header";
import { LeadsWorkspace } from "@/components/admin/leads/leads-workspace";

export const dynamic = "force-dynamic";

/**
 * /admin/leads — demo requests, contact messages and newsletter subscribers.
 * SALES and SUPER_ADMIN have leads:read; everyone else lands back on /admin.
 */
export default async function LeadsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  let allowed = false;
  try {
    // Throws 401/403 unless the signed-in user has leads:read.
    await requirePermission("leads:read");
    allowed = true;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    redirect("/admin");
  }

  const [users, demoTotal, contactTotal, subscriberTotal] = await Promise.all([
    // Assignee options: only roles that work leads. A SALES user must not see
    // every admin's email address (EDITORS never appear in this list).
    db.user.findMany({
      where: { active: true, role: { in: ["SALES", "SUPER_ADMIN"] } },
      select: { id: true, name: true, email: true },
      orderBy: [{ name: "asc" }],
    }),
    db.demoRequest.count(),
    db.contactMessage.count(),
    db.newsletterSubscriber.count(),
  ]);

  return (
    <div className="min-w-0">
      <PageHeader
        title="Leads"
        description="Track demo requests, contact messages and newsletter subscribers through the sales pipeline."
      />
      <LeadsWorkspace
        users={users}
        summary={{ demo: demoTotal, contact: contactTotal, newsletter: subscriberTotal }}
      />
    </div>
  );
}
