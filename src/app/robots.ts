import type { MetadataRoute } from "next";
import { getGlobalSeo } from "@/lib/seo";
import { getSettings } from "@/lib/content";

/**
 * robots.txt — driven by the admin SEO module:
 *  - global "noindex" master switch -> disallow everything
 *  - otherwise allow all and point to the sitemap (built from settings.url)
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const [settings, global] = await Promise.all([getSettings(), getGlobalSeo()]);
  const base = settings.url.replace(/\/$/, "");

  if (global.robotsMaster === "noindex") {
    return {
      rules: { userAgent: "*", disallow: "/" },
    };
  }
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${base}/sitemap.xml`,
  };
}
