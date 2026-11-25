import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { TestimonialsManager } from "@/components/admin/testimonials/testimonials-manager";
import { serializeTestimonial } from "@/components/admin/testimonials/shared";

export const dynamic = "force-dynamic";

/**
 * /admin/content/testimonials — manage the public testimonial slider.
 * Requires content:read.
 */
export default async function TestimonialsAdminPage() {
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

  const rows = await db.testimonial.findMany({ orderBy: { order: "asc" } });

  return <TestimonialsManager initialTestimonials={rows.map(serializeTestimonial)} />;
}
