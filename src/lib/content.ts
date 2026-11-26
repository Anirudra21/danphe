import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { MODULES, type Module as ModuleShape } from "@/data/modules";
import { ADDITIONAL_MODULES, PLATFORM_PLANS, type AdditionalModule, type PlatformPlan } from "@/data/additional-modules";
import { CLIENTS, MARQUEE_CLIENTS, type Client as ClientShape } from "@/data/clients";
import { TESTIMONIALS, FAQS, type Testimonial as TestimonialShape, type FAQ } from "@/data/testimonials";
import { GLOBE_COUNTRIES, type GlobeCountry } from "@/data/countries";
import { SITE, type SocialLink } from "@/data/site";
import { getPageDef } from "@/lib/page-content";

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
  "pages",
  "team",
  "jobs",
  "news",
  "globe",
  "pricing",
  "downloads",
  "seo",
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

/** Runs a DB read, falling back to static data when the DB is unreachable. */
async function safeRead<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch (err) {
    console.error("[content] database read failed, serving static fallback:", err);
    return fallback;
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
  return safeRead(async () => {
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
      ...(m.seoTitle ? { seoTitle: m.seoTitle } : {}),
      ...(m.seoDescription ? { seoDescription: m.seoDescription } : {}),
    }));
  }, MODULES);
}

async function loadAdditionalModules(): Promise<AdditionalModule[]> {
  return safeRead(async () => {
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
  }, ADDITIONAL_MODULES);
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
  async (): Promise<ClientShape[]> =>
    safeRead(async () => {
      const rows = await db.client.findMany({ orderBy: { order: "asc" } });
      if (rows.length === 0) return CLIENTS;
      return rows.map((c) => ({
        name: c.name,
        ...(c.logoPath ? { logo: c.logoPath } : {}),
      }));
    }, CLIENTS),
  ["public-clients"],
  { tags: ["clients"] }
);

export const getMarqueeClients = unstable_cache(
  async (): Promise<ClientShape[]> =>
    safeRead(async () => {
      const rows = await db.client.findMany({
        where: { showInMarquee: true },
        orderBy: { order: "asc" },
      });
      if (rows.length === 0) return MARQUEE_CLIENTS;
      return rows.map((c) => ({
        name: c.name,
        ...(c.logoPath ? { logo: c.logoPath } : {}),
      }));
    }, MARQUEE_CLIENTS),
  ["public-marquee-clients"],
  { tags: ["clients"] }
);

export const getTestimonials = unstable_cache(
  async (): Promise<TestimonialShape[]> =>
    safeRead(async () => {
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
    }, TESTIMONIALS),
  ["public-testimonials"],
  { tags: ["testimonials"] }
);

export const getFaqs = unstable_cache(
  async (): Promise<FAQ[]> =>
    safeRead(async () => {
      const rows = await db.faq.findMany({
        where: { scope: "GLOBAL" },
        orderBy: { order: "asc" },
      });
      if (rows.length === 0) return FAQS;
      return rows.map((f) => ({ question: f.question, answer: f.answer }));
    }, FAQS),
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
  async (): Promise<GlobeCountry[]> =>
    safeRead(async () => {
      // An empty table is a deliberate state (admin deleted all markers) and
      // must NOT resurrect the hardcoded list - only a DB failure falls back.
      const rows = await db.globeMarker.findMany({ orderBy: { order: "asc" } });
      return rows.map((g) => ({
        name: g.name,
        lat: g.lat,
        lng: g.lng,
        metric: g.metric,
        type: (g.type === "Partner" ? "Partner" : "Hospital") as GlobeCountry["type"],
        ...(g.isHighlighted ? { highlighted: true } : {}),
      }));
    }, GLOBE_COUNTRIES),
  ["public-globe"],
  { tags: ["globe"] }
);

export const getPlans = unstable_cache(
  async (): Promise<PlatformPlan[]> =>
    safeRead(async () => {
      const rows = await db.pricingPlan.findMany({ orderBy: { order: "asc" } });
      if (rows.length === 0) return PLATFORM_PLANS;
      return rows.map((p) => ({
        name: p.name,
        ...(p.description ? { description: p.description } : {}),
        ...(p.highlight ? { highlight: true } : {}),
        items: parseJsonArray(p.features),
      }));
    }, PLATFORM_PLANS),
  ["public-plans"],
  { tags: ["pricing"] }
);

const STATIC_DOWNLOADS: Record<string, { name: string; path: string }> = {
  brochure: { name: "Danphe HMIS Brochure", path: "/downloads/danphe-hmis-brochure.pdf" },
  presentation: { name: "Danphe Presentation", path: "/downloads/danphe-presentation.pdf" },
};

export const getDownload = unstable_cache(
  async (slug: string): Promise<{ name: string; path: string } | null> =>
    safeRead(async () => {
      const row = await db.download.findUnique({ where: { slug } });
      if (!row || !row.path) return STATIC_DOWNLOADS[slug] ?? null;
      return { name: row.name, path: row.path };
    }, STATIC_DOWNLOADS[slug] ?? null),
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
  heading: "Enterprise-Grade, Open-Source Hospital Management System",
  subtitle: "Complete HIMS with Integrated EMR & EHR — Trusted by 60+ Hospitals",
  ctaPrimary: { label: "Schedule a Demo", href: "/schedule-a-demo" },
  ctaSecondary: { label: "Explore Solutions", href: "/solutions" },
  stats: [
    { icon: "Building2", value: 60, suffix: "+", label: "Hospitals" },
    { icon: "Layers", value: 9, suffix: "+", label: "Integrated Modules" },
    { icon: "Globe", value: 100, suffix: "%", label: "Web-Based" },
    { icon: "Clock", value: 24, suffix: "/7", label: "Support" },
  ],
};

export const getHeroContent = unstable_cache(
  async (): Promise<HeroContent> =>
    safeRead(async () => {
      const row = await db.homeSection.findUnique({ where: { key: "hero" } });
      if (!row) return DEFAULT_HERO;
      const parsed = parseJson<Partial<HeroContent>>(row.content, {});
      return {
        ...DEFAULT_HERO,
        ...parsed,
        stats: Array.isArray(parsed.stats) && parsed.stats.length > 0 ? parsed.stats : DEFAULT_HERO.stats,
      };
    }, DEFAULT_HERO),
  ["public-hero"],
  { tags: ["homepage"] }
);

export interface SectionMeta {
  key: string;
  visible: boolean;
  order: number;
}

export const getHomeSections = unstable_cache(
  async (): Promise<SectionMeta[]> =>
    safeRead(async () => {
      const rows = await db.homeSection.findMany({ orderBy: { order: "asc" } });
      if (rows.length === 0) return [];
      return rows.map((r) => ({ key: r.key, visible: r.visible, order: r.order }));
    }, []),
  ["public-home-sections"],
  { tags: ["homepage"] }
);

export interface AboutContent {
  points: string[];
}

export const DEFAULT_ABOUT: AboutContent = {
  points: [
    "Helping our customer to take lead in their business using Information Technology",
    "Time tested products to increase customer operational efficiency immediately",
    "Availability of information's in right product will help in right decision making",
  ],
};

export const getAboutContent = unstable_cache(
  async (): Promise<AboutContent> =>
    safeRead(async () => {
      const row = await db.homeSection.findUnique({ where: { key: "about" } });
      if (!row) return DEFAULT_ABOUT;
      const parsed = parseJson<Partial<AboutContent>>(row.content, {});
      const points = Array.isArray(parsed.points)
        ? parsed.points.filter((p): p is string => typeof p === "string" && p.length > 0)
        : [];
      return points.length > 0 ? { points } : DEFAULT_ABOUT;
    }, DEFAULT_ABOUT),
  ["public-about"],
  { tags: ["homepage"] }
);

export interface CtaContent {
  badge: string;
  heading: string;
  text: string;
}

export const DEFAULT_CTA: CtaContent = {
  badge: "Transform Your Healthcare Operations",
  heading: "Subscribe for a Transformative Demo of Our Cutting-Edge Solutions!",
  text: "Subscribe now for a personalized demo and unlock the future with innovative solutions tailored to enhance efficiency and elevate your overall experience.",
};

export const getCtaContent = unstable_cache(
  async (): Promise<CtaContent> =>
    safeRead(async () => {
      const row = await db.homeSection.findUnique({ where: { key: "cta" } });
      if (!row) return DEFAULT_CTA;
      const parsed = parseJson<Record<string, unknown>>(row.content, {});
      const pick = (k: string, d: string) =>
        typeof parsed[k] === "string" && parsed[k] !== "" ? (parsed[k] as string) : d;
      return {
        badge: pick("badge", DEFAULT_CTA.badge),
        heading: pick("heading", DEFAULT_CTA.heading),
        text: pick("text", DEFAULT_CTA.text),
      };
    }, DEFAULT_CTA),
  ["public-cta"],
  { tags: ["homepage"] }
);

// ---------------------------------------------------------------------------
// Page sections, team, jobs, news (admin "Pages" module)
// ---------------------------------------------------------------------------

export interface PageSectionRow {
  content: Record<string, unknown>;
  visible: boolean;
  order: number;
}

/** True when the stored value should override the default (non-empty). */
function isOverride(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === "string") return v !== "";
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

/** DB content merged over the registry defaults (per top-level field). */
export function mergeSectionDefaults(
  content: Record<string, unknown>,
  defaults: Record<string, unknown>
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...defaults };
  for (const [k, v] of Object.entries(content)) {
    if (isOverride(v)) out[k] = v;
  }
  return out;
}

/**
 * All editable sections of one page, defaults merged in, keyed by section key
 * (without the page prefix, e.g. { hero: {...}, about: {...} }).
 * `visible` reports section visibility; a missing row renders defaults visible.
 */
export const getPageContent = unstable_cache(
  async (pageKey: string): Promise<{ sections: Record<string, Record<string, unknown>>; visible: Record<string, boolean> }> => {
    const def = getPageDef(pageKey);
    if (!def) return { sections: {}, visible: {} };
    const sections: Record<string, Record<string, unknown>> = {};
    const visible: Record<string, boolean> = {};
    const rows = await safeRead(
      async () => {
        const found = await db.pageSection.findMany({ where: { key: { startsWith: `${pageKey}.` } } });
        return found.map((row) => ({ key: row.key, content: row.content, visible: row.visible }));
      },
      [] as { key: string; content: string; visible: boolean }[]
    );
    const byKey = new Map(rows.map((r) => [r.key, r] as const));
    for (const section of def.sections) {
      const shortKey = section.key.slice(pageKey.length + 1);
      const row = byKey.get(section.key);
      const stored = row ? parseJson<Record<string, unknown>>(row.content, {}) : {};
      sections[shortKey] = mergeSectionDefaults(stored, section.defaults);
      visible[shortKey] = row ? row.visible : true;
    }
    return { sections, visible };
  },
  ["public-page-content"],
  { tags: ["pages"] }
);

export interface TeamMemberItem {
  name: string;
  role: string;
  photo: string;
}

const FALLBACK_TEAM: TeamMemberItem[] = [
  { name: "Ram P. Dhungana", role: "Chairman", photo: "/images/team/ram-dhungana.jpg" },
  { name: "Dr Prabhat Adhikari, MD", role: "Co-Founder and\nClinical Director", photo: "/images/team/prabhat-adhikari.jpg" },
  { name: "Shiv P Koirala", role: "Co-Founder and\nTechnical Director", photo: "/images/team/shiv-koirala.jpg" },
  { name: "Dr.Binod Dhungana, MD, MBA", role: "Co-founder and Director", photo: "/images/team/binod-dhungana.jpg" },
];

export const getTeamMembers = unstable_cache(
  async (): Promise<TeamMemberItem[]> =>
    safeRead(async () => {
      // An empty table is deliberate (admin hid all members) - no fallback.
      const rows = await db.teamMember.findMany({ where: { active: true }, orderBy: { order: "asc" } });
      return rows.map((m) => ({ name: m.name, role: m.role, photo: m.photo }));
    }, FALLBACK_TEAM),
  ["public-team"],
  { tags: ["team"] }
);

export interface JobOpeningItem {
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
  email: string;
}

const FALLBACK_JOBS: JobOpeningItem[] = [
  {
    title: "Senior React Developer",
    department: "Engineering",
    location: "Kathmandu, Nepal",
    type: "Full-time",
    description: "We are looking for an experienced React developer to join our frontend team working on Danphe HMIS.",
    email: "",
  },
  {
    title: "QA Engineer",
    department: "Quality Assurance",
    location: "Kathmandu, Nepal",
    type: "Full-time",
    description: "Join our QA team to ensure the highest quality of our hospital management software.",
    email: "",
  },
];

export const getJobOpenings = unstable_cache(
  async (): Promise<JobOpeningItem[]> =>
    safeRead(async () => {
      const rows = await db.jobOpening.findMany({ where: { active: true }, orderBy: { order: "asc" } });
      if (rows.length === 0) return FALLBACK_JOBS;
      return rows.map((j) => ({
        title: j.title,
        department: j.department,
        location: j.location,
        type: j.type,
        description: j.description,
        email: j.email,
      }));
    }, FALLBACK_JOBS),
  ["public-jobs"],
  { tags: ["jobs"] }
);

export interface NewsPostItem {
  title: string;
  date: string;
  author: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  link: string;
}

const FALLBACK_NEWS: NewsPostItem[] = [
  {
    title: "Navigating the Healthcare Landscape: A Comprehensive Guide to HIPAA Compliance in Hospitals.",
    date: "Jan 8, 2024",
    author: "Danphe Health",
    image: "/images/news/hipaa-compliance.jpg",
    imageAlt: "Navigating the Healthcare Landscape: A Comprehensive Guide to HIPAA Compliance in Hospitals.",
    excerpt:
      "In the ever-evolving realm of healthcare, safeguarding patient information is of paramount importance. The Health Insurance Portability and Accountability Act (HIPAA) plays a central role in ensuring the confidentiality, integrity, and availability of patient data.",
    link: "",
  },
  {
    title: "2023 Recap of AI developments",
    date: "Jan 3, 2024",
    author: "Digwatch",
    image: "/images/news/ai-recap.png",
    imageAlt: "2023 Recap of AI developments",
    excerpt:
      "In the swiftly evolving landscape of the artificial intelligence technology, returning to the incipit of this revolutionary invention's precise moment of origin is complex. However, in the third decade of the 20th century, the earliest materialisation of such ideas and concepts occurred in literature.",
    link: "",
  },
  {
    title: "Importance of Electronic Health Records in Nursing",
    date: "May 4, 2023",
    author: "Regis College",
    image: "/images/news/ehr-nursing.jpg",
    imageAlt: "Importance of Electronic Health Records in Nursing",
    excerpt:
      "In 2009, only 12% of hospitals used EHRs, according to the Office of the National Coordinator for Health Information Technology. By 2021 — thanks in part to $27 billion in financial incentives from Congress — EHRs were almost universal, with 96% of hospitals adopting them.",
    link: "",
  },
  {
    title: "How do electronic health records (EHR or EMR) make healthcare better?",
    date: "Feb 17, 2023",
    author: "Eduhealth System",
    image: "/images/news/ehr-emr-better.jpg",
    imageAlt: "How do electronic health records (EHR or EMR) make healthcare better?",
    excerpt:
      "There is a growing interest in EHRs around the world. Technology and innovations are changing the health industry, governments and organizations are focusing on providing better health services to the public.",
    link: "",
  },
];

export const getNewsPosts = unstable_cache(
  async (): Promise<NewsPostItem[]> =>
    safeRead(async () => {
      const rows = await db.newsPost.findMany({ where: { active: true }, orderBy: { order: "asc" } });
      if (rows.length === 0) return FALLBACK_NEWS;
      return rows.map((n) => ({
        title: n.title,
        date: n.date,
        author: n.author,
        image: n.image,
        imageAlt: n.imageAlt,
        excerpt: n.excerpt,
        link: n.link,
      }));
    }, FALLBACK_NEWS),
  ["public-news"],
  { tags: ["news"] }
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
  logo: string;
  favicon: string;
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
  logo: "/images/brand/logo.png",
  favicon: "/favicon.ico",
  seo: {
    title: "Danphe Health - a complete solution for HIMS with EMR",
    description: SITE.description,
    ogImage: "/images/og/og-image.png",
  },
};

export const getSettings = unstable_cache(
  async (): Promise<SiteSettings> =>
    safeRead(async () => {
      const rows = await db.siteSetting.findMany();
      const map = new Map(rows.map((r) => [r.key, r.value] as const));
      const str = (k: string, d: string) => (map.has(k) && map.get(k) !== "" ? (map.get(k) as string) : d);
      const socials = parseJson<SocialLink[] | null>(map.get("site.socials") ?? "", null);
      return {
        // site.name is the brand name ("Danphe Health"); company.name is the
        // legal entity ("Imark Digital Pvt. Ltd."). The title template uses
        // the brand name, matching the reference "Pharmacy - Danphe Health".
        name: str("site.name", SETTING_DEFAULTS.name),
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
        logo: str("site.logo", SETTING_DEFAULTS.logo),
        favicon: str("site.favicon", SETTING_DEFAULTS.favicon),
        seo: {
          title: str("seo.defaultTitle", SETTING_DEFAULTS.seo.title),
          description: str("seo.defaultDescription", SETTING_DEFAULTS.seo.description),
          ogImage: str("seo.ogImage", SETTING_DEFAULTS.seo.ogImage),
        },
      };
    }, SETTING_DEFAULTS),
  ["public-settings"],
  { tags: ["settings"] }
);
