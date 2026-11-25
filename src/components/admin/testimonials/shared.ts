import { mediaUrl } from "@/components/admin/media-url";

/** Testimonial row as serialized by the admin API + server pages. */
export interface TestimonialRow {
  id: string;
  quote: string;
  name: string;
  organization: string;
  logoPath: string | null;
  logoUrl: string | null;
  order: number;
  active: boolean;
}

export function serializeTestimonial(t: {
  id: string;
  quote: string;
  name: string;
  organization: string;
  logoPath: string;
  order: number;
  active: boolean;
}): TestimonialRow {
  return {
    id: t.id,
    quote: t.quote,
    name: t.name,
    organization: t.organization,
    logoPath: t.logoPath ? t.logoPath : null,
    logoUrl: mediaUrl(t.logoPath),
    order: t.order,
    active: t.active,
  };
}

/** Truncates a quote for card previews (140 chars + ellipsis). */
export function truncateQuote(quote: string, max = 140): string {
  const trimmed = quote.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}...`;
}
