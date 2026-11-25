import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { PricingManager } from "@/components/admin/pricing/pricing-manager";
import { serializePlan } from "@/components/admin/pricing/shared";

export const dynamic = "force-dynamic";

/**
 * /admin/content/pricing — edit the Basic and Advance platform plans.
 * Requires content:read.
 */
export default async function PricingAdminPage() {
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

  const rows = await db.pricingPlan.findMany({ orderBy: { order: "asc" } });

  return <PricingManager initialPlans={rows.map(serializePlan)} />;
}
