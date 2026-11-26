import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, FileText } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState } from "@/components/admin/empty-state";
import { PAGES } from "@/lib/page-content";

export const dynamic = "force-dynamic";

/**
 * /admin/content/pages — every editable public page. Each card links to the
 * per-page section editor. Requires content:read.
 */
export default async function PagesAdminPage() {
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

  const rows = await db.pageSection.findMany({ select: { key: true, visible: true } });
  const byKey = new Map(rows.map((r) => [r.key, r] as const));

  return (
    <div>
      <PageHeader
        title="Pages"
        description="Every public page, its sections and content — editable here and live on the site immediately after saving."
      />
      {PAGES.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<FileText className="h-8 w-8" aria-hidden />} title="No pages" description="The registry is empty." />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PAGES.map((page) => {
            const sections = page.sections;
            const hidden = sections.filter((s) => byKey.get(s.key)?.visible === false).length;
            return (
              <Link
                key={page.key}
                href={`/admin/content/pages/${page.key}`}
                className="group flex h-full flex-col justify-between rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-lg"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-base font-semibold text-foreground">{page.title}</h2>
                    <span className="font-mono text-xs text-muted-foreground">{page.path}</span>
                  </div>
                  {page.description ? <p className="text-sm text-muted-foreground">{page.description}</p> : null}
                  <p className="mt-3 text-xs text-muted-foreground">
                    {sections.length} section{sections.length === 1 ? "" : "s"}
                    {hidden > 0 ? ` · ${hidden} hidden` : ""}
                    {page.entity ? ` · ${page.entityLabel}` : ""}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                  Manage content
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
