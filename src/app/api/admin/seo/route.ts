import { z } from "zod";
import { db } from "@/lib/db";
import { runD1Batch } from "@/lib/d1-batch";
import {
  assertSameOrigin,
  clientIp,
  handleApiError,
  ok,
  parseBody,
  requirePermission,
} from "@/lib/api-helpers";
import { writeAudit } from "@/lib/audit";
import { revalidateContent } from "@/lib/content";
import { SEO_PAGES } from "@/lib/seo";

/**
 * GET /api/admin/seo — global SEO settings + every per-page row (content:read)
 * PUT /api/admin/seo — update the GLOBAL SEO settings (content:write)
 *     { defaultTitle?, defaultDescription?, ogImage?, keywords?: string[],
 *       twitterHandle?, twitterCard?, robotsMaster?, structuredData? }
 * Values are stored in SiteSetting keys (seo.*), so they survive re-seeds and
 * stay in one canonical place.
 */

const globalSchema = z.object({
  defaultTitle: z.string().trim().max(200).optional(),
  defaultDescription: z.string().trim().max(500).optional(),
  ogImage: z.string().trim().max(1000).optional(),
  keywords: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
  twitterHandle: z
    .string()
    .trim()
    .max(30)
    .regex(/^$|^@[\w.]+$/, "Twitter handle must look like @handle")
    .optional(),
  twitterCard: z.enum(["summary", "summary_large_image"]).optional(),
  robotsMaster: z.enum(["index", "noindex"]).optional(),
  structuredData: z.boolean().optional(),
});

const SETTING_MAP: Record<string, string> = {
  defaultTitle: "seo.defaultTitle",
  defaultDescription: "seo.defaultDescription",
  ogImage: "seo.ogImage",
  twitterHandle: "seo.twitterHandle",
};

function serializeRow(row: {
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
}) {
  let keywords: string[] = [];
  try {
    const parsed = JSON.parse(row.keywords);
    if (Array.isArray(parsed)) keywords = parsed.filter((v): v is string => typeof v === "string");
  } catch {
    keywords = [];
  }
  return {
    key: row.key,
    title: row.title,
    description: row.description,
    keywords,
    canonical: row.canonical,
    ogTitle: row.ogTitle,
    ogDescription: row.ogDescription,
    ogImage: row.ogImage,
    noindex: row.noindex,
    nofollow: row.nofollow,
    sitemapIncluded: row.sitemapIncluded,
    sitemapPriority: row.sitemapPriority,
    sitemapChangeFreq: row.sitemapChangeFreq,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const [settingRows, pageRows] = await Promise.all([
      db.siteSetting.findMany({ where: { key: { startsWith: "seo." } } }),
      db.pageSeo.findMany({ orderBy: { key: "asc" } }),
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
    return ok({
      global: {
        defaultTitle: str("seo.defaultTitle"),
        defaultDescription: str("seo.defaultDescription"),
        ogImage: str("seo.ogImage"),
        keywords,
        twitterHandle: str("seo.twitterHandle"),
        twitterCard: str("seo.twitterCard") || "summary_large_image",
        robotsMaster: str("seo.robotsMaster") || "index",
        structuredData: str("seo.structuredData") !== "false",
      },
      pages: pageRows.map(serializeRow),
      // Registry entries with no row yet (so the UI can show every page)
      registry: SEO_PAGES.map((p) => ({ key: p.key, label: p.label, path: p.path })),
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, globalSchema);

    const updates: Record<string, string> = {};
    for (const [field, settingKey] of Object.entries(SETTING_MAP)) {
      const value = (body as Record<string, unknown>)[field];
      if (typeof value === "string") updates[settingKey] = value;
    }
    if (body.keywords !== undefined) updates["seo.keywords"] = JSON.stringify(body.keywords);
    if (body.twitterCard !== undefined) updates["seo.twitterCard"] = body.twitterCard;
    if (body.robotsMaster !== undefined) updates["seo.robotsMaster"] = body.robotsMaster;
    if (body.structuredData !== undefined) updates["seo.structuredData"] = String(body.structuredData);

    if (Object.keys(updates).length === 0) {
      return ok({ global: updates, note: "nothing to update" });
    }

    const before: Record<string, string> = {};
    for (const key of Object.keys(updates)) {
      const row = await db.siteSetting.findUnique({ where: { key } });
      before[key] = row?.value ?? "";
    }

    const updatedAt = new Date().toISOString();
    await runD1Batch(
      Object.entries(updates).map(([key, value]) => ({
        sql: 'INSERT INTO "SiteSetting" ("key", "value", "updatedAt") VALUES (?, ?, ?) ON CONFLICT("key") DO UPDATE SET "value" = excluded."value", "updatedAt" = excluded."updatedAt"',
        params: [key, value, updatedAt],
      })),
    );

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "PageSeo",
      entityId: "global",
      before,
      after: updates,
      ip: clientIp(request),
    });
    revalidateContent(["seo", "settings"]);

    return ok({ global: updates });
  } catch (err) {
    return handleApiError(err, request);
  }
}
