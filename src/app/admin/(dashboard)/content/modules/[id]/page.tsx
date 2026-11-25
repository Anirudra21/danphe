import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { requirePermission } from "@/lib/api-helpers";
import { EmptyState } from "@/components/admin/empty-state";
import { ModuleEditor } from "@/components/admin/modules/module-editor";
import { serializeModule } from "@/lib/module-server";

export const dynamic = "force-dynamic";

/**
 * /admin/content/modules/[id] — full module editor. Loads the module plus its
 * MODULE-scope FAQs and resolves media preview URLs before handing off to the
 * client editor.
 */
export default async function ModuleEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  let canWrite = false;
  try {
    const user = await requirePermission("content:read");
    canWrite = can(user.role, "content:write");
  } catch {
    redirect("/admin");
  }

  const moduleRow = await db.module.findUnique({ where: { id } });
  if (!moduleRow) {
    return (
      <div className="min-w-0">
        <EmptyState
          title="Module not found"
          description="It may have been deleted by another admin. Check the modules list for the current set."
          action={
            <Link
              href="/admin/content/modules"
              className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Back to modules
            </Link>
          }
        />
      </div>
    );
  }

  const [faqs, iconAsset, imageAsset] = await Promise.all([
    db.faq.findMany({
      where: { scope: "MODULE", moduleSlug: moduleRow.slug },
      orderBy: { order: "asc" },
    }),
    moduleRow.iconPath
      ? db.mediaAsset.findUnique({ where: { path: moduleRow.iconPath } })
      : Promise.resolve(null),
    moduleRow.imagePath
      ? db.mediaAsset.findUnique({ where: { path: moduleRow.imagePath } })
      : Promise.resolve(null),
  ]);

  // Resolve preview URLs: static assets keep their path, uploads resolve via
  // the MediaAsset row (fallback: /uploads/<path>).
  const previewUrl = (path: string, asset: { publicUrl: string } | null): string => {
    if (asset?.publicUrl) return asset.publicUrl;
    if (!path) return "";
    return path.startsWith("/") ? path : `/uploads/${path}`;
  };

  return (
    <ModuleEditor
      module={serializeModule(moduleRow, faqs.length)}
      faqs={faqs.map((f) => ({ question: f.question, answer: f.answer }))}
      canWrite={canWrite}
      mediaUrls={{
        icon: previewUrl(moduleRow.iconPath, iconAsset),
        image: previewUrl(moduleRow.imagePath, imageAsset),
      }}
    />
  );
}
