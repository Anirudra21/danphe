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

/**
 * PUT    /api/admin/news/[id] — update (content:write)
 * DELETE /api/admin/news/[id] — remove (content:write)
 */

const updateSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(300).optional(),
    date: z
      .string()
      .trim()
      .max(40)
      .regex(/^$|^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
      .nullable()
      .optional(),
    author: z.string().trim().max(150).nullable().optional(),
    image: z.string().trim().max(1000).nullable().optional(),
    imageAlt: z.string().trim().max(300).nullable().optional(),
    excerpt: z.string().trim().max(2000).nullable().optional(),
    link: z
      .string()
      .trim()
      .max(1000)
      .refine((v) => v === "" || v.startsWith("http://") || v.startsWith("https://"), {
        message: "Link must start with http:// or https://",
      })
      .nullable()
      .optional(),
    active: z.boolean().optional(),
    order: z.number().int().min(0).optional(),
  })
  .refine(
    (v) =>
      v.title !== undefined ||
      v.date !== undefined ||
      v.author !== undefined ||
      v.image !== undefined ||
      v.imageAlt !== undefined ||
      v.excerpt !== undefined ||
      v.link !== undefined ||
      v.active !== undefined ||
      v.order !== undefined,
    { message: "Provide at least one field to update" }
  );

type Post = {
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
};

function serialize(n: Post) {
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

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.newsPost.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "News post not found", "NOT_FOUND");

    const data: {
      title?: string;
      date?: string;
      author?: string;
      image?: string;
      imageAlt?: string;
      excerpt?: string;
      link?: string;
      active?: boolean;
      order?: number;
    } = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.date !== undefined) data.date = body.date ?? "";
    if (body.author !== undefined) data.author = body.author ?? "";
    if (body.image !== undefined) data.image = body.image ?? "";
    if (body.imageAlt !== undefined) data.imageAlt = body.imageAlt ?? "";
    if (body.excerpt !== undefined) data.excerpt = body.excerpt ?? "";
    if (body.link !== undefined) data.link = body.link ?? "";
    if (body.active !== undefined) data.active = body.active;
    if (body.order !== undefined) data.order = body.order;

    const updated = await db.newsPost.update({ where: { id }, data });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "NewsPost",
      entityId: id,
      before: serialize(before),
      after: serialize(updated),
      ip: clientIp(request),
    });
    revalidateContent(["news"]);

    return ok({ post: serialize(updated) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const { id } = await params;

    const before = await db.newsPost.findUnique({ where: { id } });
    if (!before) throw new ApiError(404, "News post not found", "NOT_FOUND");

    await db.newsPost.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "NewsPost",
      entityId: id,
      before: serialize(before),
      ip: clientIp(request),
    });
    revalidateContent(["news"]);

    return ok();
  } catch (err) {
    return handleApiError(err, request);
  }
}
