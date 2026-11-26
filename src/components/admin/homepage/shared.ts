/** Homepage section row as serialized by the admin API + server pages. */
export interface SectionRow {
  id: string;
  key: string;
  /** Parsed JSON payload (shape depends on the section key). */
  content: Record<string, unknown>;
  visible: boolean;
  order: number;
  updatedAt: string;
}

/** Friendly titles for the section keys (order is taken from the DB). */
export const SECTION_TITLES: Record<string, string> = {
  hero: "Hero",
  marquee: "Client marquee",
  about: "About Danphe",
  modules: "Module explorer",
  outcomes: "Outcomes",
  trusted: "Trusted by",
  why: "Why Danphe",
  opensource: "Open source",
  technology: "Technology",
  globe: "Globe & regions",
  testimonials: "Testimonials",
  faq: "FAQ",
  contact: "Contact",
  cta: "Call to action",
};

export function sectionTitle(key: string): string {
  return SECTION_TITLES[key] ?? key;
}

/** Sections that only support visibility/order (no content editor). */
export const CONTENT_SECTIONS = ["hero", "about", "cta"] as const;
export type ContentSectionKey = (typeof CONTENT_SECTIONS)[number];

export function hasContentEditor(key: string): boolean {
  return (CONTENT_SECTIONS as readonly string[]).includes(key);
}

// ---------------------------------------------------------------------------
// Hero content shape
// ---------------------------------------------------------------------------

export const HERO_ICON_KEYS = ["Building2", "Layers", "Globe", "Clock"] as const;
export type HeroIconKey = (typeof HERO_ICON_KEYS)[number];

export interface HeroStat {
  icon: string;
  value: number;
  suffix: string;
  label: string;
}

export interface CtaLink {
  label: string;
  href: string;
}

export interface HeroContent {
  badge: string;
  heading: string;
  subtitle: string;
  ctaPrimary: CtaLink;
  ctaSecondary: CtaLink;
  stats: HeroStat[];
}

export interface AboutContent {
  points: string[];
}

export interface CtaContent {
  badge: string;
  heading: string;
  text: string;
  primaryCta: CtaLink;
  secondaryCta: CtaLink;
}

/** Safe hero draft from arbitrary parsed JSON (falls back to blanks). */
export function coerceHero(content: Record<string, unknown>): HeroContent {
  const str = (v: unknown): string => (typeof v === "string" ? v : "");
  const link = (v: unknown): CtaLink => {
    const obj = (v ?? {}) as Record<string, unknown>;
    return { label: str(obj.label), href: str(obj.href) };
  };
  const rawStats = Array.isArray(content.stats) ? content.stats : [];
  const stats: HeroStat[] = rawStats
    .map((s) => {
      const obj = (s ?? {}) as Record<string, unknown>;
      return {
        icon: typeof obj.icon === "string" && (HERO_ICON_KEYS as readonly string[]).includes(obj.icon)
          ? obj.icon
          : "Building2",
        value: typeof obj.value === "number" && Number.isFinite(obj.value) ? obj.value : 0,
        suffix: typeof obj.suffix === "string" ? obj.suffix : "",
        label: typeof obj.label === "string" ? obj.label : "",
      };
    })
    .slice(0, 6);
  return {
    badge: str(content.badge),
    heading: str(content.heading),
    subtitle: str(content.subtitle),
    ctaPrimary: link(content.ctaPrimary),
    ctaSecondary: link(content.ctaSecondary),
    stats: stats.length > 0 ? stats : [{ icon: "Building2", value: 0, suffix: "", label: "" }],
  };
}

/** Safe about draft (points list). */
export function coerceAbout(content: Record<string, unknown>): AboutContent {
  const points = Array.isArray(content.points)
    ? content.points.filter((p): p is string => typeof p === "string")
    : [];
  return { points: points.length > 0 ? points : [""] };
}

/** Safe cta draft. */
export function coerceCta(content: Record<string, unknown>): CtaContent {
  const str = (v: unknown): string => (typeof v === "string" ? v : "");
  const link = (v: unknown): CtaLink => {
    const obj = (v ?? {}) as Record<string, unknown>;
    return { label: str(obj.label), href: str(obj.href) };
  };
  return {
    badge: str(content.badge),
    heading: str(content.heading),
    text: str(content.text),
    primaryCta: link(content.primaryCta),
    secondaryCta: link(content.secondaryCta),
  };
}
