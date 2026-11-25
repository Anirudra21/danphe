import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/api-helpers";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/admin/page-header";
import { MediaLibrary, type MediaRow } from "@/components/admin/media/media-library";

export const dynamic = "force-dynamic";

/**
 * /admin/media - media library. Requires media:read (EDITOR and above).
 */
export default async function MediaAdminPage() {
  let allowed = false;
  try {
    await requirePermission("media:read");
    allowed = true;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    redirect("/admin");
  }

  const rows = await db.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
  const initialAssets: MediaRow[] = rows.map((r) => ({
    id: r.id,
    path: r.path,
    publicUrl: r.publicUrl,
    filename: r.filename,
    folder: r.folder,
    mimeType: r.mimeType,
    size: r.size,
    width: r.width,
    height: r.height,
    altText: r.altText,
    thumbUrl: r.thumbUrl,
    source: r.source,
    uploadedBy: r.uploadedBy,
    createdAt: r.createdAt.toISOString(),
  }));
  const folders = [...new Set(rows.map((r) => r.folder))].sort();

  return (
    <>
      <PageHeader
        title="Media Library"
        description="Upload, preview, rename and delete the images and PDFs used across the site."
      />
      <MediaLibrary initialAssets={initialAssets} folders={folders} />
    </>
  );
}
