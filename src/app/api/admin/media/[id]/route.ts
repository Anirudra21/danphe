import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { remove } from "@/lib/storage";
import { findMediaUsages } from "@/lib/media-usage";
import { writeAudit } from "@/lib/audit";
import { requirePermission, handleApiError, assertSameOrigin } from "@/lib/api-helpers";
import { clientIp } from "@/lib/rate-limit";

/**
 * PATCH  /api/admin/media/[id]  { filename?, altText? }
 * DELETE /api/admin/media/[id]?force=true   (409 when still in use)
 */
const patchSchema = z.object({
  filename: z.string().trim().min(1).max(200).optional(),
  altText: z.string().trim().max(500).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const user = await requirePermission("media:write");
    const { id } = await params;

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    const parsed = patchSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 });
    }

    const before = await db.mediaAsset.findUnique({ where: { id } });
    if (!before) return NextResponse.json({ error: "Asset not found" }, { status: 404 });

    const asset = await db.mediaAsset.update({
      where: { id },
      data: {
        ...(parsed.data.filename !== undefined ? { filename: parsed.data.filename } : {}),
        ...(parsed.data.altText !== undefined ? { altText: parsed.data.altText } : {}),
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "MediaAsset",
      entityId: id,
      before: { filename: before.filename, altText: before.altText },
      ip: clientIp(request),
      after: { filename: asset.filename, altText: asset.altText },
    });

    return NextResponse.json({ ok: true, asset });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const user = await requirePermission("media:write");
    const { id } = await params;
    const force = new URL(request.url).searchParams.get("force") === "true";

    const asset = await db.mediaAsset.findUnique({ where: { id } });
    if (!asset) return NextResponse.json({ error: "Asset not found" }, { status: 404 });

    if (asset.source === "STATIC") {
      return NextResponse.json(
        { error: "Static assets shipped with the site cannot be deleted. Uploads only." },
        { status: 400 }
      );
    }

    const usages = await findMediaUsages(asset.path);
    if (usages.length > 0 && !force) {
      return NextResponse.json(
        {
          error: `This file is still used in ${usages.length} place${usages.length === 1 ? "" : "s"}. Remove the references first or confirm a forced deletion.`,
          code: "IN_USE",
          usages,
        },
        { status: 409 }
      );
    }

    await remove(asset.path);
    if (asset.thumbUrl) {
      const thumb = `${asset.path}.thumb.webp`;
      await remove(thumb).catch(() => null);
    }
    await db.mediaAsset.delete({ where: { id } });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "DELETE",
      entity: "MediaAsset",
      entityId: id,
      before: { path: asset.path, filename: asset.filename, usages },
      ip: clientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, request);
  }
}
