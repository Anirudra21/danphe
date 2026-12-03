import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { runD1Batch } from "@/lib/d1-batch";
import { writeAudit } from "@/lib/audit";
import { emailConfigured } from "@/lib/email";
import { requirePermission, handleApiError, assertSameOrigin, parseBody } from "@/lib/api-helpers";
import { revalidateContent } from "@/lib/content";
import { settingsSchema, settingsToValues, type SettingsPayload } from "@/lib/settings";

/**
 * GET /api/admin/settings   - the editable site settings (settings:read)
 * PUT /api/admin/settings   - save all settings at once (settings:write)
 */

export function toPayload(rows: { key: string; value: string }[]): SettingsPayload {
  const map = new Map(rows.map((r) => [r.key, r.value] as const));
  const str = (k: string, d = "") => map.get(k) ?? d;
  let socials: SettingsPayload["socials"] = [];
  try {
    const parsed = JSON.parse(str("site.socials", "[]"));
    if (Array.isArray(parsed)) socials = parsed.slice(0, 8);
  } catch {
    socials = [];
  }
  return {
    companyName: str("company.name", "Imark Digital Pvt. Ltd."),
    siteUrl: str("site.url", "https://danphehealth.com"),
    tagline: str("site.tagline"),
    description: str("site.description"),
    email: str("contact.email", "info@danphehealth.com"),
    phone: str("contact.phone"),
    phoneDisplay: str("contact.phoneDisplay"),
    address: str("contact.address"),
    copyright: str("site.copyright"),
    footerText: str("site.footerText"),
    mapEmbed: str("site.mapEmbed"),
    logo: str("site.logo", "/images/brand/logo.png"),
    favicon: str("site.favicon", "/favicon.ico"),
    socials,
    maintenanceMode: map.get("site.maintenanceMode") === "true",
  };
}

export async function GET() {
  try {
    await requirePermission("settings:read");
    const rows = await db.siteSetting.findMany();
    return NextResponse.json({ ok: true, settings: toPayload(rows), emailConfigured: emailConfigured() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requirePermission("settings:write");
    const payload = await parseBody(request, settingsSchema);

    const before = toPayload(await db.siteSetting.findMany());
    const values = settingsToValues(payload);

    const updatedAt = new Date().toISOString();
    await runD1Batch(
      Object.entries(values).map(([key, value]) => ({
        sql: 'INSERT INTO "SiteSetting" ("key", "value", "updatedAt") VALUES (?, ?, ?) ON CONFLICT("key") DO UPDATE SET "value" = excluded."value", "updatedAt" = excluded."updatedAt"',
        params: [key, value, updatedAt],
      })),
    );

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "UPDATE",
      entity: "SiteSetting",
      entityId: "settings",
      before,
      after: payload,
    });

    revalidateContent(["settings"]);

    return NextResponse.json({ ok: true, settings: payload });
  } catch (err) {
    return handleApiError(err, request);
  }
}
