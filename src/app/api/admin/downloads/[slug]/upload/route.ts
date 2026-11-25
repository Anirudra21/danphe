import { db } from "@/lib/db";
import {
  ApiError,
  assertSameOrigin,
  clientIp,
  handleApiError,
  ok,
  requirePermission,
} from "@/lib/api-helpers";
import { writeAudit } from "@/lib/audit";
import { revalidateContent } from "@/lib/content";
import { upload } from "@/lib/storage";
import { serializeDownload } from "@/components/admin/downloads/shared";

/**
 * POST /api/admin/downloads/[slug]/upload — attach a new PDF version (downloads:write).
 *
 * Multipart form fields:
 *   file (required) — PDF only, magic bytes "%PDF-" enforced, <= 25 MB
 *   name (optional) — new display name for the download
 *
 * Creates a DownloadVersion (version = currentVersion + 1), points
 * Download.path at the new file and bumps currentVersion. The public site
 * links update immediately (revalidateTag "downloads").
 */

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

function toDisplay(row: { slug: string; name: string; path: string; currentVersion: number }) {
  return { slug: row.slug, name: row.name, path: row.path, currentVersion: row.currentVersion };
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("downloads:write");
    const { slug } = await params;

    const download = await db.download.findUnique({ where: { slug } });
    if (!download) throw new ApiError(404, "Download not found", "NOT_FOUND");

    // Reject oversized bodies before buffering the multipart payload.
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(declaredLength) && declaredLength > MAX_PDF_BYTES + 64 * 1024) {
      throw new ApiError(413, "PDF files are limited to 25 MB", "TOO_LARGE");
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      // Bodies above the server/proxy request limit fail while parsing.
      if (declaredLength > 1024 * 1024) {
        throw new ApiError(
          413,
          "The upload is too large for this server's request body limit. Keep files under 25 MB.",
          "TOO_LARGE"
        );
      }
      throw new ApiError(400, "Expected a multipart form body", "VALIDATION");
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new ApiError(422, "Attach a PDF file in the 'file' field", "VALIDATION");
    }
    if (file.type && file.type !== "application/pdf") {
      throw new ApiError(415, "Only PDF files can be uploaded", "UNSUPPORTED_TYPE");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0) {
      throw new ApiError(422, "The file is empty", "VALIDATION");
    }
    if (buffer.length > MAX_PDF_BYTES) {
      throw new ApiError(413, "PDF files are limited to 25 MB", "TOO_LARGE");
    }
    if (buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
      throw new ApiError(415, "The file content is not a valid PDF", "UNSUPPORTED_TYPE");
    }

    const nameField = form.get("name");
    const newName =
      typeof nameField === "string" ? nameField.trim().slice(0, 150) : "";

    const stored = await upload(buffer, file.name || `${slug}.pdf`, "application/pdf", "downloads", "pdf");

    const version = download.currentVersion + 1;
    const versionRow = await db.downloadVersion.create({
      data: {
        downloadId: download.id,
        path: stored.path,
        version,
        uploadedBy: user.email,
      },
    });
    const updated = await db.download.update({
      where: { slug },
      data: {
        path: stored.path,
        currentVersion: version,
        ...(newName ? { name: newName } : {}),
      },
    });

    // Best-effort: register the file in the media library so the picker and
    // the "used in" checks know about it. Never blocks the upload.
    try {
      await db.mediaAsset.create({
        data: {
          path: stored.path,
          publicUrl: stored.publicUrl,
          filename: stored.path.split("/").pop() ?? stored.path,
          originalName: file.name,
          folder: "downloads",
          mimeType: "application/pdf",
          size: stored.size,
          source: "UPLOAD",
          uploadedBy: user.email,
        },
      });
    } catch (err) {
      console.error("[downloads] media asset registration failed:", err);
    }

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Download",
      entityId: download.id,
      before: toDisplay(download),
      after: { ...toDisplay(updated), newVersion: versionRow.version, uploadedBy: user.email },
      ip: clientIp(request),
    });
    revalidateContent(["downloads"]);

    const row = await db.download.findUnique({
      where: { slug },
      include: { versions: { orderBy: { version: "desc" } } },
    });

    return ok(
      {
        download: serializeDownload(row ?? { ...updated, versions: [] }),
        version: {
          id: versionRow.id,
          path: versionRow.path,
          version: versionRow.version,
          uploadedBy: versionRow.uploadedBy,
          createdAt: versionRow.createdAt.toISOString(),
        },
      },
      201
    );
  } catch (err) {
    return handleApiError(err, request);
  }
}
