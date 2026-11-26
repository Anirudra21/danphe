import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/content";
import { SEO_PAGES, getPageSeo } from "@/lib/seo";

/**
 * sitemap.xml — fully admin-driven:
 *  - base URL from Site Settings
 *  - static routes from the SEO page registry + each page's PageSeo row
 *    (inclusion, priority, change frequency, noindex respected)
 *  - solution pages from the published modules in the database
 */
export const revalidate = 3600; // rebuild at most hourly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const settings = await getSettings();
  const base = settings.url.replace(/\/$/, "");

  // Static-ish pages from the SEO registry (skip the dynamic /solution/[slug]
  // template entry; its pages come from the module table below).
  const keys = SEO_PAGES.filter((p) => p.key !== "solution").map((p) => p.key);
  const seoRows = await Promise.all(keys.map((k) => getPageSeo(k)));

  const pages: MetadataRoute.Sitemap = [];
  for (const row of seoRows) {
    if (!row.sitemapIncluded || row.noindex) continue;
    const def = SEO_PAGES.find((p) => p.key === row.key)!;
    pages.push({
      url: `${base}${def.path === "/" ? "/" : def.path}`,
      changeFrequency: row.sitemapChangeFreq,
      priority: row.sitemapPriority,
    });
  }

  // Solution detail pages (published CORE modules only — ADDITIONAL modules
  // have no dedicated detail page, matching generateStaticParams)
  let modules: { slug: string; updatedAt: Date }[] = [];
  try {
    modules = await db.module.findMany({
      where: { published: true, category: "CORE" },
      select: { slug: true, updatedAt: true },
    });
  } catch {
    modules = [];
  }
  const solutionSeo = await getPageSeo("solution");
  const modulePages: MetadataRoute.Sitemap = solutionSeo.sitemapIncluded
    ? modules.map((m) => ({
        url: `${base}/solution/${m.slug}`,
        lastModified: m.updatedAt,
        changeFrequency: solutionSeo.sitemapChangeFreq,
        priority: solutionSeo.sitemapPriority,
      }))
    : [];

  return [...pages, ...modulePages];
}
