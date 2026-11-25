/**
 * Resolves a stored media path to a browser-renderable URL.
 * Paths starting with "/" are static public assets; bucket keys such as
 * "images/clients/x.webp" resolve to the local /uploads mount (or, in
 * production, a Supabase Storage URL registered in MediaAsset.publicUrl).
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("/")) return path;
  return `/uploads/${path}`;
}
