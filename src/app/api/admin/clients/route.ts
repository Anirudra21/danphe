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
import { initialsFromName, serializeClient } from "@/components/admin/clients/shared";

/**
 * GET  /api/admin/clients           — all clients ordered (content:read)
 * POST /api/admin/clients           — create (content:write)
 *        { name 2-150, logoPath?|null, url?|null http(s), featured?, showInMarquee? }
 *        Initials are computed server-side from the name.
 */

const createSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
  logoPath: z.string().trim().min(1).max(500).nullable().optional(),
  url: z
    .url()
    .refine((v) => v.startsWith("http://") || v.startsWith("https://"), {
      message: "URL must start with http:// or https://",
    })
    .nullable()
    .optional(),
  featured: z.boolean().optional().default(false),
  showInMarquee: z.boolean().optional().default(true),
});

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.client.findMany({ orderBy: { order: "asc" } });
    return ok({ clients: rows.map(serializeClient) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, createSchema);

    const last = await db.client.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
    const client = await db.client.create({
      data: {
        name: body.name,
        logoPath: body.logoPath ?? null,
        initials: initialsFromName(body.name),
        url: body.url ?? null,
        order: (last?.order ?? -1) + 1,
        featured: body.featured,
        showInMarquee: body.showInMarquee,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "Client",
      entityId: client.id,
      after: serializeClient(client),
      ip: clientIp(request),
    });
    revalidateContent(["clients"]);

    return ok({ client: serializeClient(client) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
