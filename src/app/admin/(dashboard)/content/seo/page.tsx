import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { SEO_PAGES } from "@/lib/seo";
import { SeoManager, type GlobalSeoForm, type PageSeoForm } from "@/components/admin/seo/seo-manager";

export const dynamic = "force-dynamic";

/**
 * /admin/content/seo — global SEO defaults + per-page overrides.
 * Requires content:read (SEO is content, so EDITORs manage it).
 */
export default async function SeoAdminPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/admin/login");
  }

  let allowed = false;
  try {
    await requirePermission("content:read");
    allowed = true;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    redirect("/admin");
  }

  const [settingRows, pageRows] = await Promise.all([
    db.siteSetting.findMany({ where: { key: { startsWith: "seo." } } }),
    db.pageSeo.findMany(),
  ]);
  const map = new Map(settingRows.map((r) => [r.key, r.value] as const));
  const str = (k: string) => map.get(k) ?? "";
  let keywords: string[] = [];
  try {
    const parsed = JSON.parse(str("seo.keywords"));
    if (Array.isArray(parsed)) keywords = parsed.filter((v): v is string => typeof v === "string");
  } catch {
    keywords = [];
  }

  const global: GlobalSeoForm = {
    defaultTitle: str("seo.defaultTitle") || "Danphe Health - a complete solution for HIMS with EMR",
    defaultDescription: str("seo.defaultDescription") || "",
    ogImage: str("seo.ogImage") || "/images/og/og-image.png",
    keywords,
    twitterHandle: str("seo.twitterHandle") || "@DanpheHealth",
    twitterCard: str("seo.twitterCard") || "summary_large_image",
    robotsMaster: str("seo.robotsMaster") || "index",
    structuredData: str("seo.structuredData") !== "false",
  };

  const rowMap = new Map(pageRows.map((r) => [r.key, r] as const));
  const pages: PageSeoForm[] = SEO_PAGES.map((def) => {
    const row = rowMap.get(def.key);
    let pageKeywords: string[] = [];
    if (row) {
      try {
        const parsed = JSON.parse(row.keywords);
        if (Array.isArray(parsed)) pageKeywords = parsed.filter((v): v is string => typeof v === "string");
      } catch {
        pageKeywords = [];
      }
    }
    return {
      key: def.key,
      label: def.label,
      path: def.path,
      title: row?.title ?? "",
      description: row?.description ?? "",
      keywords: pageKeywords,
      canonical: row?.canonical ?? "",
      ogTitle: row?.ogTitle ?? "",
      ogDescription: row?.ogDescription ?? "",
      ogImage: row?.ogImage ?? "",
      noindex: row?.noindex ?? false,
      nofollow: row?.nofollow ?? false,
      sitemapIncluded: row?.sitemapIncluded ?? true,
      sitemapPriority: row?.sitemapPriority ?? def.priority,
      sitemapChangeFreq: row?.sitemapChangeFreq ?? def.changeFreq,
    };
  });

  return <SeoManager initialGlobal={global} initialPages={pages} />;
}
