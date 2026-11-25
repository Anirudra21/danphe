import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

/**
 * Storage abstraction for admin-uploaded media.
 *
 * - With SUPABASE_SECRET_KEY configured -> Supabase Storage (bucket from
 *   SUPABASE_STORAGE_BUCKET, public-read, folder-organized).
 * - Without it (local dev) -> the local disk under public/uploads, served as
 *   /uploads/... Both modes expose the same upload/delete/getPublicUrl API.
 *
 * Only the server-side secret client is ever created here; the browser never
 * sees the secret key. The static assets shipped in /public keep being served
 * locally and are registered in the MediaAsset table by the seed script.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY ?? "";
export const SUPABASE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? "media";

let cachedClient: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

export function isSupabaseStorageMode(): boolean {
  return supabaseAdmin() !== null;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export type UploadKind = "image" | "pdf";

const MAX_SIZES: Record<UploadKind, number> = {
  image: 5 * 1024 * 1024, // 5 MB
  pdf: 25 * 1024 * 1024, // 25 MB
};

const IMAGE_MIME = ["image/png", "image/jpeg", "image/webp"];

export class StorageError extends Error {}

function magicOk(buffer: Buffer, mime: string, kind: UploadKind): boolean {
  if (kind === "pdf") {
    return mime === "application/pdf" && buffer.subarray(0, 5).toString("latin1") === "%PDF-";
  }
  if (!IMAGE_MIME.includes(mime)) return false;
  const b = buffer;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return true; // PNG
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return true; // JPEG
  if (
    b.length >= 12 &&
    b.subarray(0, 4).toString("latin1") === "RIFF" &&
    b.subarray(8, 12).toString("latin1") === "WEBP"
  )
    return true; // WEBP
  return false;
}

export function validateUpload(buffer: Buffer, mime: string, kind: UploadKind): void {
  if (buffer.length === 0) throw new StorageError("The file is empty");
  if (buffer.length > MAX_SIZES[kind]) {
    throw new StorageError(
      `File exceeds the ${(MAX_SIZES[kind] / 1024 / 1024).toFixed(0)} MB limit`
    );
  }
  // SVG is rejected on purpose: client-rendered SVG can carry scripts.
  if (mime === "image/svg+xml") {
    throw new StorageError("SVG uploads are not supported. Use PNG, JPEG or WebP.");
  }
  if (!magicOk(buffer, mime, kind)) {
    throw new StorageError("File content does not match its type (magic bytes check failed)");
  }
}

// ---------------------------------------------------------------------------
// Optimization (images only) via sharp
// ---------------------------------------------------------------------------

async function optimizeImage(buffer: Buffer): Promise<{
  main: Buffer;
  thumb: Buffer;
  width: number;
  height: number;
}> {
  const sharp = (await import("sharp")).default;
  const main = await sharp(buffer)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  const thumb = await sharp(buffer)
    .rotate()
    .resize({ width: 400, height: 400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 70 })
    .toBuffer();
  const meta = await sharp(main).metadata();
  return {
    main,
    thumb,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

export function slugifyFilename(name: string): string {
  const base = path.basename(name, path.extname(name));
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const hash = crypto.randomBytes(5).toString("hex");
  return `${slug || "file"}-${hash}`;
}

export function thumbPathOf(pathStr: string): string {
  return `${pathStr}.thumb.webp`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface UploadResult {
  path: string;
  publicUrl: string;
  thumbPath: string | null;
  thumbUrl: string | null;
  mimeType: string;
  size: number;
  width: number;
  height: number;
}

export async function upload(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  folder: string,
  kind: UploadKind
): Promise<UploadResult> {
  validateUpload(buffer, mimeType, kind);

  const client = supabaseAdmin();

  if (kind === "image") {
    const optimized = await optimizeImage(buffer);
    const name = slugifyFilename(originalName);
    const mainPath = `${folder}/${name}.webp`;
    const thumbPath = thumbPathOf(mainPath);
    const size = optimized.main.length;

    if (client) {
      const { error: e1 } = await client.storage
        .from(SUPABASE_BUCKET)
        .upload(mainPath, optimized.main, { contentType: "image/webp", upsert: false });
      if (e1) throw new StorageError(`Supabase upload failed: ${e1.message}`);
      // Thumbnails are best-effort.
      await client.storage
        .from(SUPABASE_BUCKET)
        .upload(thumbPath, optimized.thumb, { contentType: "image/webp", upsert: false });

      return {
        path: mainPath,
        publicUrl: publicUrlFor(mainPath),
        thumbPath,
        thumbUrl: publicUrlFor(thumbPath),
        mimeType: "image/webp",
        size,
        width: optimized.width,
        height: optimized.height,
      };
    }

    // Local disk fallback (development)
    await writeLocal(mainPath, optimized.main);
    await writeLocal(thumbPath, optimized.thumb);
    return {
      path: mainPath,
      publicUrl: publicUrlFor(mainPath),
      thumbPath,
      thumbUrl: publicUrlFor(thumbPath),
      mimeType: "image/webp",
      size,
      width: optimized.width,
      height: optimized.height,
    };
  }

  // PDFs are stored as-is.
  const name = slugifyFilename(originalName);
  const pdfPath = `${folder}/${name}.pdf`;
  if (client) {
    const { error } = await client.storage
      .from(SUPABASE_BUCKET)
      .upload(pdfPath, buffer, { contentType: "application/pdf", upsert: false });
    if (error) throw new StorageError(`Supabase upload failed: ${error.message}`);
  } else {
    await writeLocal(pdfPath, buffer);
  }
  return {
    path: pdfPath,
    publicUrl: publicUrlFor(pdfPath),
    thumbPath: null,
    thumbUrl: null,
    mimeType: "application/pdf",
    size: buffer.length,
    width: 0,
    height: 0,
  };
}

export function publicUrlFor(pathStr: string): string {
  const client = supabaseAdmin();
  if (client) {
    const { data } = client.storage.from(SUPABASE_BUCKET).getPublicUrl(pathStr);
    return data.publicUrl;
  }
  return `/uploads/${pathStr}`;
}

export async function remove(pathStr: string): Promise<void> {
  const client = supabaseAdmin();
  if (client) {
    await client.storage.from(SUPABASE_BUCKET).remove([pathStr]);
    return;
  }
  const abs = localAbs(pathStr);
  try {
    await unlink(abs);
  } catch {
    // Missing file on disk is fine.
  }
}

async function writeLocal(pathStr: string, data: Buffer): Promise<void> {
  const abs = localAbs(pathStr);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, data);
}

function localAbs(pathStr: string): string {
  const safe = pathStr.replace(/\.\./g, "").replace(/^\/+/, "");
  return path.join(process.cwd(), "public", "uploads", safe);
}
