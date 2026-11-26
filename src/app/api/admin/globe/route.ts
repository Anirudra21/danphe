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
import { serializeMarker } from "@/components/admin/globe/shared";

/**
 * GET  /api/admin/globe — all markers ordered (content:read)
 * POST /api/admin/globe — create marker (content:write)
 *        { name 2-80, lat -90..90, lng -180..180, metric? <= 50, type Hospital|Partner,
 *          isHighlighted? boolean — the default/focus country on the public globe }
 */

const markerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  lat: z.number().min(-90, "Latitude must be between -90 and 90").max(90, "Latitude must be between -90 and 90"),
  lng: z
    .number()
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180"),
  metric: z.string().trim().max(50, "Metric is limited to 50 characters").optional().default(""),
  type: z.enum(["Hospital", "Partner"]),
  isHighlighted: z.boolean().optional().default(false),
});

export async function GET(request: Request) {
  try {
    await requirePermission("content:read");
    const rows = await db.globeMarker.findMany({ orderBy: { order: "asc" } });
    return ok({ markers: rows.map(serializeMarker) });
  } catch (err) {
    return handleApiError(err, request);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request); // CSRF guard — must run first
    const user = await requirePermission("content:write");
    const body = await parseBody(request, markerSchema);

    const last = await db.globeMarker.findFirst({ orderBy: { order: "desc" }, select: { order: true } });
    if (body.isHighlighted) {
      // Only one default/focus country at a time.
      await db.globeMarker.updateMany({ where: { isHighlighted: true }, data: { isHighlighted: false } });
    }
    const marker = await db.globeMarker.create({
      data: {
        name: body.name,
        lat: body.lat,
        lng: body.lng,
        metric: body.metric,
        type: body.type,
        isHighlighted: body.isHighlighted,
        order: (last?.order ?? -1) + 1,
      },
    });

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "CREATE",
      entity: "GlobeMarker",
      entityId: marker.id,
      after: serializeMarker(marker),
      ip: clientIp(request),
    });
    revalidateContent(["globe"]);

    return ok({ marker: serializeMarker(marker) }, 201);
  } catch (err) {
    return handleApiError(err, request);
  }
}
