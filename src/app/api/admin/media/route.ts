import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { upload, StorageError, type UploadKind } from "@/lib/storage";
import { writeAudit } from "@/lib/audit";
import { requirePermission, handleApiError, assertSameOrigin } from "@/lib/api-helpers";
import { rateLimit, clientIp } from "@/lib/rate-limit";

/**
 * GET  /api/admin/media?search=&folder=&kind=&source=
 * POST /api/admin/media  (multipart: file, folder?, altText?)
 */

export interface MediaRow {
  id: string;
  path: string;
  publicUrl: string;
  filename: string;
  folder: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  altText: string;
  thumbUrl: string;
  source: string;
  uploadedBy: string;
  createdAt: string;
}

function serialize(row: {
  id: string;
  path: string;
  publicUrl: string;
  filename: string;
  folder: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  altText: string;
  thumbUrl: string;
  source: string;
  uploadedBy: string;
  createdAt: Date;
}): MediaRow {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function GET(request: Request) {
  try {
    await requirePermission("media:read");
    const params = new URL(request.url).searchParams;
    const search = (params.get("search") ?? "").trim().toLowerCase();
    const folder = (params.get("folder") ?? "").trim();
    const kind = params.get("kind");
    const source = params.get("source");

    const rows = await db.mediaAsset.findMany({
      where: {
        ...(search
          ? {
              OR: [
                { filename: { contains: search } },
                { altText: { contains: search } },
                { path: { contains: search } },
              ],
            }
          : {}),
        ...(folder ? { folder } : {}),
        ...(source === "UPLOAD" || source === "STATIC" ? { source } : {}),
        ...(kind === "pdf"
          ? { mimeType: "application/pdf" }
          : kind === "image"
            ? { NOT: { mimeType: "application/pdf" } }
            : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    return NextResponse.json({ ok: true, assets: rows.map(serialize), total: rows.length });
  } catch (err) {
    return handleApiError(err, request);
  }
}

// Whitelisted upload folders. The images/* entries match the static library
// tabs so uploaded and static assets group together in the media library.
const FOLDERS = [
  "uploads",
  "clients",
  "modules",
  "brand",
  "downloads",
  "misc",
  "images/clients",
  "images/modules",
  "images/modules/icons",
] as const;

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requirePermission("media:write");

    const limited = await rateLimit(`media:upload:${user.id}`, 60, 3600);
    if (!limited.ok) {
      return NextResponse.json(
        { error: "Too many uploads, try again later", code: "RATE_LIMITED" },
        { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } }
      );
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json({ error: "Expected a multipart form body" }, { status: 400 });
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file field" }, { status: 422 });
    }
    const folderRaw = String(form.get("folder") ?? "uploads");
    const folder = (FOLDERS as readonly string[]).includes(folderRaw) ? folderRaw : "uploads";
    const altText = String(form.get("altText") ?? "").slice(0, 500);

    const mime = file.type || "application/octet-stream";
    const kind: UploadKind = mime === "application/pdf" ? "pdf" : "image";
    if (kind === "image" && !["image/png", "image/jpeg", "image/webp"].includes(mime)) {
      return NextResponse.json(
        { error: "Only PNG, JPEG, WebP images and PDF files are accepted" },
        { status: 422 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    let stored;
    try {
      stored = await upload(buffer, file.name || "file", mime, folder, kind);
    } catch (err) {
      if (err instanceof StorageError) {
        return NextResponse.json({ error: err.message }, { status: 422 });
      }
      throw err;
    }

    const asset = await db.mediaAsset.create({
      data: {
        path: stored.path,
        publicUrl: stored.publicUrl,
        filename: file.name || stored.path.split("/").pop() || "file",
        originalName: file.name || "",
        folder,
        mimeType: stored.mimeType,
        size: stored.size,
        width: stored.width || null,
        height: stored.height || null,
        altText,
        source: "UPLOAD",
        thumbUrl: stored.thumbUrl ?? "",
        uploadedBy: user.email,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "MediaAsset",
      entityId: asset.id,
      ip: clientIp(request),
      after: { path: asset.path, filename: asset.filename, folder, size: asset.size },
    });

    return NextResponse.json({ ok: true, asset: serialize(asset) }, { status: 201 });
  } catch (err) {
    return handleApiError(err, request);
  }
}
