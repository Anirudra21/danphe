import { z } from "zod";

/**
 * Site Settings schema + key mapping, shared by the admin API route, the
 * settings page and the client form (isomorphic - no server imports).
 */

export const SETTINGS_KEYS = [
  "company.name",
  "site.url",
  "site.tagline",
  "site.description",
  "site.copyright",
  "site.footerText",
  "site.mapEmbed",
  "site.maintenanceMode",
  "site.logo",
  "site.favicon",
  "contact.phone",
  "contact.phoneDisplay",
  "contact.email",
  "contact.address",
  "site.socials",
  "seo.defaultTitle",
  "seo.defaultDescription",
  "seo.ogImage",
] as const;

export const socialIconSchema = z.enum(["facebook", "instagram", "linkedin", "youtube"]);
export type SocialIcon = z.infer<typeof socialIconSchema>;

export const settingsSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required").max(120),
  siteUrl: z.string().trim().url("Must be a valid URL").max(300),
  tagline: z.string().trim().max(300),
  description: z.string().trim().max(500),
  email: z.string().trim().email("Must be a valid email").max(200),
  phone: z.string().trim().max(40),
  phoneDisplay: z.string().trim().max(60),
  address: z.string().trim().max(300),
  copyright: z.string().trim().max(200),
  footerText: z.string().trim().max(500),
  mapEmbed: z
    .string()
    .trim()
    .max(1000)
    .refine((v) => v === "" || /^https?:\/\//.test(v), "Must be an https URL or empty"),
  logo: z.string().trim().max(500),
  favicon: z.string().trim().max(500),
  socials: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        // "#" is the reference site's placeholder for "not yet linked".
        href: z
          .string()
          .trim()
          .max(300)
          .refine((v) => v === "" || v === "#" || /^https?:\/\//.test(v), "Must be an https URL or #"),
        icon: socialIconSchema,
      })
    )
    .max(8),
  maintenanceMode: z.boolean(),
  seoTitle: z.string().trim().min(1).max(200),
  seoDescription: z.string().trim().max(300),
  ogImage: z.string().trim().max(500),
});
export type SettingsPayload = z.infer<typeof settingsSchema>;

export const SOCIAL_ICON_OPTIONS: { value: SocialIcon; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "youtube", label: "YouTube" },
];

/** Maps a settings payload to the flat key/value rows stored in the database. */
export function settingsToValues(payload: SettingsPayload): Record<string, string> {
  return {
    "company.name": payload.companyName,
    "site.url": payload.siteUrl,
    "site.tagline": payload.tagline,
    "site.description": payload.description,
    "site.copyright": payload.copyright,
    "site.footerText": payload.footerText,
    "site.mapEmbed": payload.mapEmbed,
    "site.maintenanceMode": String(payload.maintenanceMode),
    "site.logo": payload.logo,
    "site.favicon": payload.favicon,
    "contact.phone": payload.phone,
    "contact.phoneDisplay": payload.phoneDisplay,
    "contact.email": payload.email,
    "contact.address": payload.address,
    "site.socials": JSON.stringify(payload.socials),
    "seo.defaultTitle": payload.seoTitle,
    "seo.defaultDescription": payload.seoDescription,
    "seo.ogImage": payload.ogImage,
  };
}
