/**
 * Resolves a stored media path to a browser-renderable URL.
 * Paths starting with "/" are static public assets; storage keys such as
 * "clients/x.webp" resolve to the local /uploads mount (the value registered
 * in MediaAsset.publicUrl always wins when present).
 */
export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("/")) return path;
  return `/uploads/${path}`;
}
