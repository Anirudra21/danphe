import { z } from "zod";
import { db } from "@/lib/db";
import {
  ApiError,
  assertSameOrigin,
  clientIp,
  handleApiError,
  ok,
  parseBody,
  requirePermission,
} from "@/lib/api-helpers";
import { writeAudit } from "@/lib/audit";
import { revalidateContent } from "@/lib/content";
import { seoPageDef } from "@/lib/seo";

/**
 * PUT /api/admin/seo/[key] — save per-page SEO overrides (content:write).
 * The key must exist in the SEO page registry ("home", "company", ...).
 * Empty fields inherit the global settings at render time.
 */

const bodySchema = z.object({
  title: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().max(500).optional().default(""),
  keywords: z.array(z.string().trim().min(1).max(100)).max(30).optional().default([]),
  canonical: z
    .string()
    .trim()
    .max(500)
    .regex(/^$|^\/[\w\-./%:]*$/, "Canonical must be an absolute path starting with /")
    .optional()
    .default(""),
  ogTitle: z.string().trim().max(200).optional().default(""),
  ogDescription: z.string().trim().max(500).optional().default(""),
  ogImage: z.string().trim().max(1000).optional().default(""),
  noindex: z.boolean().optional().default(false),
  nofollow: z.boolean().optional().default(false),
  sitemapIncluded: z.boolean().optional().default(true),
  sitemapPriority: z.number().min(0).max(1).optional().default(0.5),
  sitemapChangeFreq: z.enum(["daily", "weekly", "monthly", "yearly"]).optional().default("monthly"),
});

export async function PUT(request: Request, { params }: { params: Promise<{ key: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { key } = await params;

    const def = seoPageDef(key);
    if (!def) throw new ApiError(404, "Unknown SEO page key", "NOT_FOUND");

    const body = await parseBody(request, bodySchema);
    const data = {
      title: body.title,
      description: body.description,
      keywords: JSON.stringify(body.keywords),
      canonical: body.canonical,
      ogTitle: body.ogTitle,
      ogDescription: body.ogDescription,
      ogImage: body.ogImage,
      noindex: body.noindex,
      nofollow: body.nofollow,
      sitemapIncluded: body.sitemapIncluded,
      sitemapPriority: body.sitemapPriority,
      sitemapChangeFreq: body.sitemapChangeFreq,
    };

    const before = await db.pageSeo.findUnique({ where: { key } });
    const updated = await db.pageSeo.upsert({
      where: { key },
      create: { key, ...data },
      update: data,
    });

    const serialize = (row: typeof updated) => ({
      key: row.key,
      title: row.title,
      description: row.description,
      keywords: JSON.parse(row.keywords) as string[],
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
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: before ? "UPDATE" : "CREATE",
      entity: "PageSeo",
      entityId: key,
      before: before ? serialize(before) : undefined,
      after: serialize(updated),
      ip: clientIp(request),
    });
    revalidateContent(["seo"]);

    return ok({ page: serialize(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}
