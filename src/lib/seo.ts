import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/content";
import { CHANGE_FREQ_OPTIONS, type ChangeFreq } from "@/lib/seo-constants";

/**
 * Admin-managed SEO for every public page.
 *
 * Two layers:
 *   1. GLOBAL defaults — SiteSetting keys (seo.*) edited on the SEO admin page
 *   2. PER-PAGE overrides — PageSeo rows (one per route)
 *
 * Empty per-page fields inherit the global value; every getter falls back to
 * the code defaults when the database is unreachable, so metadata never breaks
 * the page render. Admin saves revalidate the "seo" tag.
 */

// ---------------------------------------------------------------------------
// Page registry (every route that participates in SEO + sitemap)
// ---------------------------------------------------------------------------

export interface SeoPageDef {
  key: string;
  label: string;
  path: string;
  /** default title (used when neither PageSeo nor global settings define one) */
  title: string;
  description: string;
  priority: number;
  changeFreq: "daily" | "weekly" | "monthly" | "yearly";
}

export const SEO_PAGES: SeoPageDef[] = [
  {
    key: "home",
    label: "Home",
    path: "/",
    title: "Danphe Health - a complete solution for HIMS with EMR",
    description: "Danphe Health is a complete solution for HIMS with EMR, offering precision in healthcare information management",
    priority: 1,
    changeFreq: "weekly",
  },
  {
    key: "solutions",
    label: "Solutions",
    path: "/solutions",
    title: "Solutions — HIMS with EMR Modules",
    description:
      "Explore Danphe Health HIMS modules: Patient Administration, OPD, IPD, OT, SSF, Pathology, Pharmacy, Inventory and Queue Management — plus radiology, finance, HR, emergency, telehealth and insurance modules.",
    priority: 0.9,
    changeFreq: "monthly",
  },
  {
    key: "solution",
    label: "Solution Detail (module pages)",
    path: "/solution/[slug]",
    title: "Solution",
    description: "Danphe Health HIMS module details.",
    priority: 0.8,
    changeFreq: "monthly",
  },
  {
    key: "schedule-a-demo",
    label: "Schedule a Demo",
    path: "/schedule-a-demo",
    title: "Schedule a Demo",
    description:
      "Schedule a personalized demo of Danphe Health HIMS with EMR. Our dedicated sales associate will contact you within 24 hours.",
    priority: 0.8,
    changeFreq: "monthly",
  },
  {
    key: "clients",
    label: "Clients",
    path: "/clients",
    title: "Our Clients — Trusted by 53+ Hospitals",
    description:
      "Danphe Health is trusted by 53+ hospitals and healthcare institutions across Nepal and beyond, including Manipal, Tilganga, APF Hospital, Charak and many more.",
    priority: 0.7,
    changeFreq: "monthly",
  },
  {
    key: "company",
    label: "Company",
    path: "/company",
    title: "Company",
    description:
      "About Imark Digital and Danphe Health — empowering healthcare through customized software solutions from Kathmandu, Nepal.",
    priority: 0.6,
    changeFreq: "monthly",
  },
  {
    key: "contact",
    label: "Contact",
    path: "/contact",
    title: "Contact Us",
    description:
      "Contact Danphe Health and Imark Digital Pvt. Ltd. in Kathmandu, Nepal. Sales enquiries, hospital technical support and business partnerships.",
    priority: 0.6,
    changeFreq: "monthly",
  },
  {
    key: "news-events",
    label: "News & Events",
    path: "/news-events",
    title: "News & Events",
    description: "Stay updated with the latest happenings and upcoming events from Danphe HIMS.",
    priority: 0.5,
    changeFreq: "monthly",
  },
  {
    key: "careers",
    label: "Careers",
    path: "/careers",
    title: "Career",
    description:
      "Career opportunities at Danphe Health — do your best work at Danphe and grow with our team in Kathmandu, Nepal.",
    priority: 0.5,
    changeFreq: "monthly",
  },
  {
    key: "faqs",
    label: "FAQs",
    path: "/faqs",
    title: "FAQs",
    description: "Everything you need to know about DANPHE HMIS — frequently asked questions.",
    priority: 0.4,
    changeFreq: "monthly",
  },
  {
    key: "danphe-community",
    label: "Danphe Community",
    path: "/danphe-community",
    title: "Danphe Community — Coming Soon",
    description: "Get notified when the Danphe Health community launches.",
    priority: 0.3,
    changeFreq: "yearly",
  },
  {
    key: "privacy-policy",
    label: "Privacy Policy",
    path: "/privacy-policy",
    title: "Privacy Policy",
    description: "How we collect, use, and protect your personal information.",
    priority: 0.3,
    changeFreq: "yearly",
  },
  {
    key: "terms-and-conditions",
    label: "Terms & Conditions",
    path: "/terms-and-conditions",
    title: "Terms & Conditions",
    description: "Terms and conditions governing the use of the DANPHE Health website.",
    priority: 0.3,
    changeFreq: "yearly",
  },
];

export function seoPageDef(key: string): SeoPageDef | undefined {
  return SEO_PAGES.find((p) => p.key === key);
}

export { CHANGE_FREQ_OPTIONS };
export type { ChangeFreq };

// ---------------------------------------------------------------------------
// Global SEO settings
// ---------------------------------------------------------------------------

export interface GlobalSeo {
  defaultTitle: string;
  defaultDescription: string;
  ogImage: string;
  keywords: string[];
  twitterHandle: string;
  twitterCard: "summary" | "summary_large_image";
  /** master switch: "noindex" hides the whole site from search engines */
  robotsMaster: "index" | "noindex";
  structuredData: boolean;
}

export const DEFAULT_GLOBAL_SEO: GlobalSeo = {
  defaultTitle: "Danphe Health - a complete solution for HIMS with EMR",
  defaultDescription: "Danphe Health is a complete solution for HIMS with EMR, offering precision in healthcare information management",
  ogImage: "/images/og/og-image.png",
  keywords: [
    "Danphe Health",
    "HIMS",
    "healthcare information management system",
    "Top HIMS system in Nepal",
    "Complete HIMS Solution in Nepal",
    "OPD management system in Nepal",
    "Payroll management system in Nepal",
  ],
  twitterHandle: "@DanpheHealth",
  twitterCard: "summary_large_image",
  robotsMaster: "index",
  structuredData: true,
};

function parseKeywords(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === "string" && v.trim() !== "").map((v) => v.trim());
  } catch {
    // fall through
  }
  return [];
}

export const getGlobalSeo = unstable_cache(
  async (): Promise<GlobalSeo> => {
    try {
      const rows = await db.siteSetting.findMany({ where: { key: { startsWith: "seo." } } });
      const map = new Map(rows.map((r) => [r.key, r.value] as const));
      const str = (k: string, d: string) => (map.has(k) && map.get(k) !== "" ? (map.get(k) as string) : d);
      return {
        defaultTitle: str("seo.defaultTitle", DEFAULT_GLOBAL_SEO.defaultTitle),
        defaultDescription: str("seo.defaultDescription", DEFAULT_GLOBAL_SEO.defaultDescription),
        ogImage: str("seo.ogImage", DEFAULT_GLOBAL_SEO.ogImage),
        keywords: map.has("seo.keywords") ? parseKeywords(map.get("seo.keywords") as string) : DEFAULT_GLOBAL_SEO.keywords,
        twitterHandle: str("seo.twitterHandle", DEFAULT_GLOBAL_SEO.twitterHandle),
        twitterCard: map.get("seo.twitterCard") === "summary" ? "summary" : "summary_large_image",
        robotsMaster: map.get("seo.robotsMaster") === "noindex" ? "noindex" : "index",
        structuredData: map.get("seo.structuredData") !== "false",
      };
    } catch {
      return DEFAULT_GLOBAL_SEO;
    }
  },
  ["global-seo"],
  { tags: ["settings", "seo"] }
);

// ---------------------------------------------------------------------------
// Per-page SEO
// ---------------------------------------------------------------------------

export interface PageSeoData {
  key: string;
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  noindex: boolean;
  nofollow: boolean;
  sitemapIncluded: boolean;
  sitemapPriority: number;
  sitemapChangeFreq: ChangeFreq;
  updatedAt: string;
}

function rowToPageSeo(row: {
  key: string;
  title: string;
  description: string;
  keywords: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  noindex: boolean;
  nofollow: boolean;
  sitemapIncluded: boolean;
  sitemapPriority: number;
  sitemapChangeFreq: string;
  updatedAt: Date;
}): PageSeoData {
  const freq = (CHANGE_FREQ_OPTIONS as readonly string[]).includes(row.sitemapChangeFreq)
    ? (row.sitemapChangeFreq as ChangeFreq)
    : "monthly";
  return {
    key: row.key,
    title: row.title,
    description: row.description,
    keywords: parseKeywords(row.keywords),
    canonical: row.canonical,
    ogTitle: row.ogTitle,
    ogDescription: row.ogDescription,
    ogImage: row.ogImage,
    noindex: row.noindex,
    nofollow: row.nofollow,
    sitemapIncluded: row.sitemapIncluded,
    sitemapPriority: row.sitemapPriority,
    sitemapChangeFreq: freq,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const getPageSeo = unstable_cache(
  async (key: string): Promise<PageSeoData> => {
    try {
      const row = await db.pageSeo.findUnique({ where: { key } });
      if (row) return rowToPageSeo(row);
    } catch {
      // fall through to defaults
    }
    const def = seoPageDef(key);
    return {
      key,
      title: "",
      description: "",
      keywords: [],
      canonical: "",
      ogTitle: "",
      ogDescription: "",
      ogImage: "",
      noindex: false,
      nofollow: false,
      sitemapIncluded: true,
      sitemapPriority: def?.priority ?? 0.5,
      sitemapChangeFreq: def?.changeFreq ?? "monthly",
      updatedAt: new Date(0).toISOString(),
    };
  },
  ["page-seo"],
  { tags: ["seo"] }
);

// ---------------------------------------------------------------------------
// Metadata builder — used by generateMetadata() on every public page
// ---------------------------------------------------------------------------

export interface BuildMetadataOptions {
  /** canonical path (defaults to the registry path for the key) */
  path?: string;
  /** fallback title when neither PageSeo nor the registry define one */
  titleFallback?: string;
  /** fallback description when neither PageSeo nor the registry define one */
  descriptionFallback?: string;
  /** set true for dynamic pages (e.g. /solution/[slug]) whose title/description
   *  must NOT be overridden by the PageSeo row (which is shared by all slugs) */
  skipPageTitleOverrides?: boolean;
  ogType?: "website" | "article";
}

export async function buildPageMetadata(key: string, opts: BuildMetadataOptions = {}): Promise<Metadata> {
  const [settings, global, page] = await Promise.all([getSettings(), getGlobalSeo(), getPageSeo(key)]);
  const def = seoPageDef(key);

  // Precedence: per-page override → dynamic fallback → registry default
  // (except home, which has no title of its own) → global default.
  // For home the admin-managed global defaultTitle must win over the
  // registry's hardcoded fallback, otherwise editing it has no effect.
  const title =
    (opts.skipPageTitleOverrides ? "" : page.title) ||
    opts.titleFallback ||
    (key === "home" ? "" : def?.title) ||
    global.defaultTitle;
  const description =
    (opts.skipPageTitleOverrides ? "" : page.description) ||
    opts.descriptionFallback ||
    (key === "home" ? "" : def?.description) ||
    global.defaultDescription;
  const keywords = page.keywords.length > 0 ? page.keywords : global.keywords;

  const canonicalPath = page.canonical || opts.path || def?.path || "/";
  const ogTitle = page.ogTitle || title;
  const ogDescription = page.ogDescription || description;
  const ogImage = page.ogImage || global.ogImage;

  const robotsIndex = !page.noindex && global.robotsMaster !== "noindex";
  const robotsFollow = !page.nofollow;

  const metadata: Metadata = {
    title: key === "home" ? { absolute: title } : title,
    description,
    keywords,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalPath,
      siteName: settings.name,
      type: opts.ogType ?? "website",
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${settings.name} - ${settings.tagline}` }],
    },
    twitter: {
      card: global.twitterCard,
      ...(global.twitterHandle ? { site: global.twitterHandle } : {}),
      title: ogTitle,
      description: ogDescription,
      images: [ogImage],
    },
    robots: {
      index: robotsIndex,
      follow: robotsFollow,
      googleBot: { index: robotsIndex, follow: robotsFollow },
    },
  };
  return metadata;
}

// ---------------------------------------------------------------------------
// Structured data (Schema.org JSON-LD) builders
// ---------------------------------------------------------------------------

export function organizationJsonLd(settings: {
  name: string;
  company: string;
  description: string;
  url: string;
  email: string;
  phone: string;
  address: string;
  socials: { href: string }[];
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.name,
    legalName: settings.company,
    description: settings.description,
    url: settings.url,
    email: settings.email,
    telephone: settings.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address,
      addressCountry: "NP",
    },
    sameAs: settings.socials.map((s) => s.href).filter((h) => h && h !== "#"),
  };
}

export function websiteJsonLd(settings: { name: string; url: string }): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: settings.name,
    url: settings.url,
  };
}

export function webPageJsonLd(opts: { name: string; description: string; url: string }): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: opts.name,
    description: opts.description,
    url: opts.url,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.path,
    })),
  };
}

export function faqPageJsonLd(faqs: { question: string; answer: string }[]): Record<string, unknown> | null {
  if (faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function softwareApplicationJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  siteName: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: opts.name,
    description: opts.description,
    url: opts.url,
    applicationCategory: "HealthApplication",
    operatingSystem: "Web",
    publisher: { "@type": "Organization", name: opts.siteName },
  };
}

export function newsArticleJsonLd(
  post: { title: string; excerpt: string; image: string; date: string; author: string; link?: string },
  baseUrl: string
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.excerpt,
    ...(post.image ? { image: [post.image] } : {}),
    ...(post.date ? { datePublished: post.date } : {}),
    author: { "@type": "Organization", name: post.author },
    mainEntityOfPage: post.link || baseUrl,
  };
}

export function contactPageJsonLd(opts: { name: string; url: string; phone: string; email: string }): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: opts.name,
    url: opts.url,
    mainEntity: {
      "@type": "Organization",
      name: opts.name,
      contactPoint: {
        "@type": "ContactPoint",
        telephone: opts.phone,
        email: opts.email,
        contactType: "customer service",
      },
    },
  };
}
