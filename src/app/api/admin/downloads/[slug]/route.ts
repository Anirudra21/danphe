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
import { serializeDownload } from "@/components/admin/downloads/shared";

/**
 * PUT /api/admin/downloads/[slug] — rename a download (downloads:write).
 * New files are attached via POST /api/admin/downloads/[slug]/upload.
 */

const updateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(150),
});

export async function PUT(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("downloads:write");
    const { slug } = await params;
    const body = await parseBody(request, updateSchema);

    const before = await db.download.findUnique({
      where: { slug },
      include: { versions: { orderBy: { version: "desc" } } },
    });
    if (!before) throw new ApiError(404, "Download not found", "NOT_FOUND");

    const updated = await db.download.update({ where: { slug }, data: { name: body.name } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "Download",
      entityId: updated.id,
      before: { slug, name: before.name, path: before.path, currentVersion: before.currentVersion },
      after: { slug, name: updated.name, path: updated.path, currentVersion: updated.currentVersion },
      ip: clientIp(request),
    });
    revalidateContent(["downloads"]);

    const row = await db.download.findUnique({
      where: { slug },
      include: { versions: { orderBy: { version: "desc" } } },
    });
    return ok({
      download: serializeDownload(row ?? { ...updated, versions: [] }),
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}
