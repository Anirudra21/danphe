import { z } from "zod";

/**
 * Isomorphic Module validation + types shared by the admin API routes and the
 * client editors (no server-only imports here - no db, no sanitize-html).
 *
 * Server-side sanitization/serialization lives in src/lib/module-server.ts.
 */

export const MODULE_CATEGORIES = ["CORE", "ADDITIONAL"] as const;
export type ModuleCategory = (typeof MODULE_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ModuleCategory, string> = {
  CORE: "Core",
  ADDITIONAL: "Additional",
};

/** Icon keys used by ADDITIONAL modules (mapped to lucide icons in the UI). */
export const ADDITIONAL_ICON_KEYS = [
  "radiology",
  "finance",
  "hr",
  "emergency",
  "telehealth",
  "insurance",
] as const;
export type AdditionalIconKey = (typeof ADDITIONAL_ICON_KEYS)[number];

export const ADDITIONAL_ICON_LABELS: Record<AdditionalIconKey, string> = {
  radiology: "Radiology",
  finance: "Finance",
  hr: "HR & Payroll",
  emergency: "Emergency",
  telehealth: "Telehealth",
  insurance: "Insurance",
};

export const MODULE_SLUG_PATTERN = /^[a-z0-9-]+$/;
export const MODULE_SLUG_HINT = "Lowercase letters, numbers and hyphens only.";

/** Serialized module as returned by the admin APIs / server pages. */
export interface ModuleAdminRow {
  id: string;
  slug: string;
  title: string;
  category: ModuleCategory;
  order: number;
  tagline: string;
  /** Sanitized rich-text HTML. */
  description: string;
  descriptionText: string;
  features: string[];
  keyFeatures: string[];
  iconPath: string;
  imagePath: string;
  imageAlt: string;
  seoTitle: string | null;
  seoDescription: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  /** Number of MODULE-scope FAQs attached to this module. */
  faqCount: number;
}

/** Serialized FAQ row. */
export interface FaqAdminRow {
  id: string;
  question: string;
  answer: string;
  scope: "GLOBAL" | "MODULE";
  moduleSlug: string | null;
  order: number;
}

// ---------------------------------------------------------------------------
// Field validators (shared between create and update schemas)
// ---------------------------------------------------------------------------

const titleField = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(150, "Title must be 150 characters or fewer");

const slugField = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(120, "Slug must be 120 characters or fewer")
  .regex(MODULE_SLUG_PATTERN, "Slug may only contain lowercase letters, numbers and hyphens");

const taglineField = z.string().trim().max(200, "Tagline must be 200 characters or fewer");

const descriptionField = z.string().max(50000, "Description is too large");

const featuresField = z
  .array(z.string().trim().min(1, "Features cannot be blank").max(300, "Each feature must be 300 characters or fewer"))
  .max(100, "At most 100 features");

const keyFeaturesField = z
  .array(z.string().trim().min(1).max(300))
  .max(4, "At most 4 key features");

const iconPathField = z.string().trim().max(300, "Icon path must be 300 characters or fewer");
const imagePathField = z.string().trim().max(300, "Image path must be 300 characters or fewer");
const imageAltField = z.string().trim().max(300, "Image alt text must be 300 characters or fewer");

const seoTitleField = z
  .string()
  .trim()
  .max(70, "SEO title must be 70 characters or fewer")
  .nullable();

const seoDescriptionField = z
  .string()
  .trim()
  .max(200, "SEO description must be 200 characters or fewer")
  .nullable();

const publishedField = z.boolean();

/** {question, answer} pair used by the module FAQ builder. */
export const faqPairSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Question must be at least 3 characters")
    .max(300, "Question must be 300 characters or fewer"),
  answer: z
    .string()
    .trim()
    .min(3, "Answer must be at least 3 characters")
    .max(3000, "Answer must be 3000 characters or fewer"),
});

/**
 * Create payload. Only title/slug/category are strictly required - everything
 * else has a sensible default so compact create dialogs work.
 */
export const moduleCreateSchema = z
  .object({
    title: titleField,
    slug: slugField,
    category: z.enum(MODULE_CATEGORIES, { message: "Category must be CORE or ADDITIONAL" }),
    tagline: taglineField.default(""),
    description: descriptionField.default(""),
    features: featuresField.default([]),
    keyFeatures: keyFeaturesField.default([]),
    iconPath: iconPathField.default(""),
    imagePath: imagePathField.default(""),
    imageAlt: imageAltField.default(""),
    seoTitle: seoTitleField.default(null),
    seoDescription: seoDescriptionField.default(null),
    published: publishedField.default(false),
  })
  .superRefine((data, ctx) => {
    if (data.keyFeatures.length > 0) {
      const known = new Set(data.features);
      for (const key of data.keyFeatures) {
        if (!known.has(key)) {
          ctx.addIssue({
            code: "custom",
            path: ["keyFeatures"],
            message: "Key features must be selected from the features list",
          });
          return;
        }
      }
    }
  });

export type ModuleCreateInput = z.infer<typeof moduleCreateSchema>;

/**
 * Update payload: every field optional (only provided fields change), plus an
 * optional `faqs` array that replaces the module-scoped FAQs (replace-all
 * semantics).
 */
export const moduleUpdateSchema = z
  .object({
    title: titleField.optional(),
    slug: slugField.optional(),
    category: z.enum(MODULE_CATEGORIES).optional(),
    tagline: taglineField.optional(),
    description: descriptionField.optional(),
    features: featuresField.optional(),
    keyFeatures: keyFeaturesField.optional(),
    iconPath: iconPathField.optional(),
    imagePath: imagePathField.optional(),
    imageAlt: imageAltField.optional(),
    seoTitle: seoTitleField.optional(),
    seoDescription: seoDescriptionField.optional(),
    published: publishedField.optional(),
    faqs: z.array(faqPairSchema).max(60, "At most 60 FAQs per module").optional(),
  })
  .refine(
    (data) => Object.values(data).some((v) => v !== undefined),
    { message: "Provide at least one field to update" }
  );

export type ModuleUpdateInput = z.infer<typeof moduleUpdateSchema>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Title -> URL slug ("OPD Management" -> "opd-management"). */
export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Plain-text extract of sanitized HTML (used for descriptionText). */
export function htmlToText(html: string): string {
  return (html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isAdditionalIconKey(value: string): value is AdditionalIconKey {
  return (ADDITIONAL_ICON_KEYS as readonly string[]).includes(value);
}
