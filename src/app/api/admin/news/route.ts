import { z } from "zod";
import { db } from "@/lib/db";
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

/**
 * GET  /api/admin/news — all posts ordered (content:read)
 * POST /api/admin/news — create (content:write)
 *       { title 2-300, date? (YYYY-MM-DD or display string), author?<=150,
 *         image?<=1000, imageAlt?<=300, excerpt?<=2000, link? http(s), active? }
 */

const createSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(300),
  date: z
    .string()
    .trim()
    .max(40)
    .regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .optional()
    .default(""),
  author: z.string().trim().max(150).optional().default(""),
  image: z.string().trim().max(1000).optional().default(""),
  imageAlt: z.string().trim().max(300).optional().default(""),
  excerpt: z.string().trim().max(2000).optional().default(""),
  link: z
    .string()
    .trim()
    .max(1000)
    .refine((v) => v === "" || v.startsWith("http://") || v.startsWith("https://"), {
      message: "Link must start with http:// or https://",
    })
    .optional()
    .default(""),
  active: z.boolean().optional().default(true),
});

function serialize(n: {
  id: string;
  title: string;
  date: string;
  author: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  link: string;
  order: number;
  active: boolean;
}) {
  return {
    id: n.id,
    title: n.title,
    date: n.date,
    author: n.author,
    image: n.image,
    imageAlt: n.imageAlt,
    excerpt: n.excerpt,
    link: n.link,
    order: n.order,
    active: n.active,
  };
}

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.newsPost.findMany({ orderBy: { order: "asc" } });
    return ok({ posts: rows.map(serialize) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, createSchema);

    const last = await db.newsPost.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
    const post = await db.newsPost.create({
      data: {
        title: body.title,
        date: body.date,
        author: body.author,
        image: body.image,
        imageAlt: body.imageAlt,
        excerpt: body.excerpt,
        link: body.link,
        active: body.active,
        order: (last?.order ?? -1) + 1,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "NewsPost",
      entityId: post.id,
      after: serialize(post),
      ip: clientIp(request),
    });
    revalidateContent(["news"]);

    return ok({ post: serialize(post) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
