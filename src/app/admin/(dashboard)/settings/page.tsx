import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/api-helpers";
import { emailConfigured } from "@/lib/email";
import { PageHeader } from "@/components/admin/page-header";
import { SettingsManager } from "@/components/admin/settings/settings-manager";
import { settingsToValues, type SettingsPayload } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * /admin/settings - site-wide settings (SUPER_ADMIN only via the proxy +
 * settings:read/write permission checks).
 */
export default async function SettingsAdminPage() {
  let allowed = false;
  try {
    await requirePermission("settings:read");
    allowed = true;
  } catch {
    allowed = false;
  }
  if (!allowed) {
    redirect("/admin");
  }

  const rows = await db.siteSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value] as const));
  const str = (k: string, d: string) => (map.has(k) && map.get(k) !== "" ? (map.get(k) as string) : d);
  let socials: SettingsPayload["socials"] = [];
  try {
    const parsed = JSON.parse(str("site.socials", "[]"));
    if (Array.isArray(parsed)) {
      socials = parsed
        .filter(
          (s): s is { label: string; href: string; icon: "facebook" | "instagram" | "linkedin" | "youtube" } =>
            typeof s?.label === "string" &&
            typeof s?.href === "string" &&
            ["facebook", "instagram", "linkedin", "youtube"].includes(s?.icon)
        )
        .slice(0, 8);
    }
  } catch {
    socials = [];
  }

  const initial: SettingsPayload = {
    companyName: str("company.name", "Imark Digital Pvt. Ltd."),
    siteUrl: str("site.url", "https://danphehealth.com"),
    tagline: str("site.tagline", ""),
    description: str("site.description", ""),
    email: str("contact.email", "info@danphehealth.com"),
    phone: str("contact.phone", ""),
    phoneDisplay: str("contact.phoneDisplay", ""),
    address: str("contact.address", ""),
    copyright: str("site.copyright", ""),
    footerText: str("site.footerText", ""),
    mapEmbed: str("site.mapEmbed", ""),
    logo: str("site.logo", "/images/brand/logo.png"),
    favicon: str("site.favicon", "/favicon.ico"),
    socials,
    maintenanceMode: map.get("site.maintenanceMode") === "true",
    seoTitle: str("seo.defaultTitle", "Danphe Health - a complete solution for HIMS with EMR"),
    seoDescription: str("seo.defaultDescription", ""),
    ogImage: str("seo.ogImage", "/images/og/og-image.png"),
  };
  // Expose the raw values to the form (used by the audit diff on save).
  void settingsToValues;

  return (
    <>
      <PageHeader
        title="Site Settings"
        description="Company identity, contact details, SEO defaults and maintenance mode."
      />
      <SettingsManager initial={initial} emailConfigured={emailConfigured()} />
    </>
  );
}
