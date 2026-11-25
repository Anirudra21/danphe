import { mediaUrl } from "@/components/admin/media-url";

/** Client row as serialized by the admin API + server pages. */
export interface ClientRow {
  id: string;
  name: string;
  logoPath: string | null;
  logoUrl: string | null;
  initials: string;
  url: string | null;
  order: number;
  featured: boolean;
  showInMarquee: boolean;
}

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "of", "for", "in", "on", "at", "to", "by",
  "with", "from", "into", "upon", "as", "is", "are", "was", "were",
]);

/**
 * Initials computed from a client name: first letters of the first three
 * "significant" words (articles/prepositions are skipped). This is the same
 * rule the API applies on create/update, so previews match stored data.
 * Examples: "Mark International Kidney Center" -> "MIK", "DANPHE Health" -> "DH".
 */
export function initialsFromName(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const significant = words.filter((w) => !STOPWORDS.has(w.toLowerCase()));
  const source = significant.length > 0 ? significant : words;
  const letters = source
    .slice(0, 3)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
  return letters;
}

/** Maps a raw Prisma client row to the serialized admin shape. */
export function serializeClient(c: {
  id: string;
  name: string;
  logoPath: string | null;
  initials: string;
  url: string | null;
  order: number;
  featured: boolean;
  showInMarquee: boolean;
}): ClientRow {
  return {
    id: c.id,
    name: c.name,
    logoPath: c.logoPath,
    logoUrl: mediaUrl(c.logoPath),
    initials: c.initials,
    url: c.url,
    order: c.order,
    featured: c.featured,
    showInMarquee: c.showInMarquee,
  };
}
