import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { MODULES, type Module as ModuleShape } from "@/data/modules";
import { ADDITIONAL_MODULES, PLATFORM_PLANS, type AdditionalModule, type PlatformPlan } from "@/data/additional-modules";
import { CLIENTS, type Client as ClientShape } from "@/data/clients";
import { TESTIMONIALS, FAQS, type Testimonial as TestimonialShape, type FAQ } from "@/data/testimonials";
import { GLOBE_COUNTRIES, type GlobeCountry } from "@/data/countries";
import { SITE, type SocialLink } from "@/data/site";

/**
 * Cached content access for the PUBLIC site.
 *
 * Every getter tries the database first (seeded from the original hardcoded
 * data files) and falls back to the static data on ANY failure or empty
 * result - the public site never crashes if the database is briefly
 * unreachable. Admin saves call revalidateContent() so edits appear
 * immediately.
 */

export const CONTENT_TAGS = [
  "modules",
  "clients",
  "testimonials",
  "faqs",
  "homepage",
  "globe",
  "pricing",
  "downloads",
  "settings",
] as const;

export type ContentTag = (typeof CONTENT_TAGS)[number];

/** Called by admin APIs after every content mutation. */
export function revalidateContent(tags: ContentTag[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag, "max");
    } catch {
      // revalidation is best-effort during dev
    }
  }
  try {
    revalidatePath("/", "layout");
  } catch {
    // ignore
  }
}

function parseJsonArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------

async function loadCoreModules(): Promise<ModuleShape[]> {
  const rows = await db.module.findMany({
    where: { category: "CORE", published: true },
    orderBy: { order: "asc" },
  });
  if (rows.length === 0) return MODULES;
  return rows.map((m) => ({
    slug: m.slug,
    title: m.title,
    tagline: m.tagline,
    description: m.description || m.descriptionText,
    icon: m.iconPath,
    image: m.imagePath,
    imageAlt: m.imageAlt,
    features: parseJsonArray(m.features),
    keyFeatures: parseJsonArray(m.keyFeatures),
  }));
}

async function loadAdditionalModules(): Promise<AdditionalModule[]> {
  const rows = await db.module.findMany({
    where: { category: "ADDITIONAL", published: true },
    orderBy: { order: "asc" },
  });
  if (rows.length === 0) return ADDITIONAL_MODULES;
  return rows.map((m) => ({
    title: m.title,
    description: m.descriptionText || stripHtml(m.description),
    icon: (m.iconPath || "radiology") as AdditionalModule["icon"],
  }));
}

export const getModules = unstable_cache(loadCoreModules, ["public-modules"], {
  tags: ["modules"],
});

export const getAdditionalModules = unstable_cache(
  loadAdditionalModules,
  ["public-additional-modules"],
  { tags: ["modules"] }
);

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

// ---------------------------------------------------------------------------
// Clients / Testimonials / FAQs
// ---------------------------------------------------------------------------

export const getClients = unstable_cache(
  async (): Promise<ClientShape[]> => {
    const rows = await db.client.findMany({ orderBy: { order: "asc" } });
    if (rows.length === 0) return CLIENTS;
    return rows.map((c) => ({
      name: c.name,
      ...(c.logoPath ? { logo: c.logoPath } : {}),
    }));
  },
  ["public-clients"],
  { tags: ["clients"] }
);

export const getMarqueeClients = unstable_cache(
  async (): Promise<ClientShape[]> => {
    const rows = await db.client.findMany({
      where: { showInMarquee: true },
      orderBy: { order: "asc" },
    });
    if (rows.length === 0) return CLIENTS;
    return rows.map((c) => ({
      name: c.name,
      ...(c.logoPath ? { logo: c.logoPath } : {}),
    }));
  },
  ["public-marquee-clients"],
  { tags: ["clients"] }
);

export const getTestimonials = unstable_cache(
  async (): Promise<TestimonialShape[]> => {
    const rows = await db.testimonial.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
    });
    if (rows.length === 0) return TESTIMONIALS;
    return rows.map((t) => ({
      name: t.name,
      logo: t.logoPath,
      quote: t.quote,
    }));
  },
  ["public-testimonials"],
  { tags: ["testimonials"] }
);

export const getFaqs = unstable_cache(
  async (): Promise<FAQ[]> => {
    const rows = await db.faq.findMany({
      where: { scope: "GLOBAL" },
      orderBy: { order: "asc" },
    });
    if (rows.length === 0) return FAQS;
    return rows.map((f) => ({ question: f.question, answer: f.answer }));
  },
  ["public-faqs"],
  { tags: ["faqs"] }
);

export async function getModuleFaqs(slug: string): Promise<FAQ[]> {
  try {
    const rows = await db.faq.findMany({
      where: { scope: "MODULE", moduleSlug: slug },
      orderBy: { order: "asc" },
    });
    return rows.map((f) => ({ question: f.question, answer: f.answer }));
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Globe / Pricing / Downloads
// ---------------------------------------------------------------------------

export const getGlobeCountries = unstable_cache(
  async (): Promise<GlobeCountry[]> => {
    const rows = await db.globeMarker.findMany({ orderBy: { order: "asc" } });
    if (rows.length === 0) return GLOBE_COUNTRIES;
    return rows.map((g) => ({
      name: g.name,
      lat: g.lat,
      lng: g.lng,
      metric: g.metric,
      type: (g.type === "Partner" ? "Partner" : "Hospital") as GlobeCountry["type"],
    }));
  },
  ["public-globe"],
  { tags: ["globe"] }
);

export const getPlans = unstable_cache(
  async (): Promise<PlatformPlan[]> => {
    const rows = await db.pricingPlan.findMany({ orderBy: { order: "asc" } });
    if (rows.length === 0) return PLATFORM_PLANS;
    return rows.map((p) => ({
      name: p.name,
      ...(p.description ? { description: p.description } : {}),
      ...(p.highlight ? { highlight: true } : {}),
      items: parseJsonArray(p.features),
    }));
  },
  ["public-plans"],
  { tags: ["pricing"] }
);

export const getDownload = unstable_cache(
  async (slug: string): Promise<{ name: string; path: string } | null> => {
    const row = await db.download.findUnique({ where: { slug } });
    if (!row || !row.path) {
      return (
        {
          brochure: { name: "Danphe HMIS Brochure", path: "/downloads/danphe-hmis-brochure.pdf" },
          presentation: { name: "Danphe Presentation", path: "/downloads/danphe-presentation.pdf" },
        } as Record<string, { name: string; path: string }>
      )[slug] ?? null;
    }
    return { name: row.name, path: row.path };
  },
  ["public-downloads"],
  { tags: ["downloads"] }
);

// ---------------------------------------------------------------------------
// Homepage sections (visibility, order and hero/about/cta content)
// ---------------------------------------------------------------------------

export interface HeroStat {
  icon: string;
  value: number;
  suffix: string;
  label: string;
}

export interface HeroContent {
  badge: string;
  heading: string;
  subtitle: string;
  ctaPrimary: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
  stats: HeroStat[];
}

export const DEFAULT_HERO: HeroContent = {
  badge: "Open-Source  •  Enterprise-Grade  •  HMIS/EMR/EHR",
  heading: "Precision in Healthcare Information Management",
  subtitle:
    "DANPHE Health is a complete solution for HIMS with EMR, offering precision in healthcare information management.",
  ctaPrimary: { label: "Schedule a Demo", href: "/schedule-a-demo" },
  ctaSecondary: { label: "Download Brochure", href: "/downloads/danphe-hmis-brochure.pdf" },
  stats: [
    { icon: "Building2", value: 60, suffix: "+", label: "Hospitals" },
    { icon: "Layers", value: 9, suffix: "+", label: "Integrated Modules" },
    { icon: "Globe", value: 100, suffix: "%", label: "Web-Based" },
    { icon: "Clock", value: 24, suffix: "/7", label: "Support" },
  ],
};

export const getHeroContent = unstable_cache(
  async (): Promise<HeroContent> => {
    const row = await db.homeSection.findUnique({ where: { key: "hero" } });
    if (!row) return DEFAULT_HERO;
    const parsed = parseJson<Partial<HeroContent>>(row.content, {});
    return {
      ...DEFAULT_HERO,
      ...parsed,
      stats: Array.isArray(parsed.stats) && parsed.stats.length > 0 ? parsed.stats : DEFAULT_HERO.stats,
    };
  },
  ["public-hero"],
  { tags: ["homepage"] }
);

export interface SectionMeta {
  key: string;
  visible: boolean;
  order: number;
}

export const getHomeSections = unstable_cache(
  async (): Promise<SectionMeta[]> => {
    const rows = await db.homeSection.findMany({ orderBy: { order: "asc" } });
    if (rows.length === 0) return [];
    return rows.map((r) => ({ key: r.key, visible: r.visible, order: r.order }));
  },
  ["public-home-sections"],
  { tags: ["homepage"] }
);

// ---------------------------------------------------------------------------
// Site settings
// ---------------------------------------------------------------------------

export interface SiteSettings {
  name: string;
  company: string;
  tagline: string;
  description: string;
  url: string;
  email: string;
  phone: string;
  phoneDisplay: string;
  address: string;
  copyright: string;
  footerText: string;
  mapEmbed: string;
  socials: SocialLink[];
  maintenanceMode: boolean;
  seo: { title: string; description: string; ogImage: string };
}

const SETTING_DEFAULTS: SiteSettings = {
  name: SITE.name,
  company: SITE.company,
  tagline: SITE.tagline,
  description: SITE.description,
  url: SITE.url,
  email: SITE.email,
  phone: SITE.phone,
  phoneDisplay: SITE.phoneDisplay,
  address: SITE.address,
  copyright: SITE.copyright,
  footerText: "",
  mapEmbed: SITE.mapEmbed,
  socials: [...SITE.socials],
  maintenanceMode: false,
  seo: {
    title: "Danphe Health - a complete solution for HIMS with EMR",
    description: SITE.description,
    ogImage: "/images/og/og-image.png",
  },
};

export const getSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const rows = await db.siteSetting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value] as const));
    const str = (k: string, d: string) => (map.has(k) && map.get(k) !== "" ? (map.get(k) as string) : d);
    const socials = parseJson<SocialLink[] | null>(map.get("site.socials") ?? "", null);
    return {
      name: str("company.name", SETTING_DEFAULTS.name),
      company: str("company.name", SETTING_DEFAULTS.company),
      tagline: str("site.tagline", SETTING_DEFAULTS.tagline),
      description: str("site.description", SETTING_DEFAULTS.description),
      url: str("site.url", SETTING_DEFAULTS.url),
      email: str("contact.email", SETTING_DEFAULTS.email),
      phone: str("contact.phone", SETTING_DEFAULTS.phone),
      phoneDisplay: str("contact.phoneDisplay", SETTING_DEFAULTS.phoneDisplay),
      address: str("contact.address", SETTING_DEFAULTS.address),
      copyright: str("site.copyright", SETTING_DEFAULTS.copyright),
      footerText: str("site.footerText", SETTING_DEFAULTS.footerText),
      mapEmbed: str("site.mapEmbed", SETTING_DEFAULTS.mapEmbed),
      socials: socials ?? SETTING_DEFAULTS.socials,
      maintenanceMode: map.get("site.maintenanceMode") === "true",
      seo: {
        title: str("seo.defaultTitle", SETTING_DEFAULTS.seo.title),
        description: str("seo.defaultDescription", SETTING_DEFAULTS.seo.description),
        ogImage: str("seo.ogImage", SETTING_DEFAULTS.seo.ogImage),
      },
    };
  },
  ["public-settings"],
  { tags: ["settings"] }
);
