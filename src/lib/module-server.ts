import sanitizeHtml from "sanitize-html";
import type { Faq, Module } from "@prisma/client";
import {
  MODULE_CATEGORIES,
  htmlToText,
  type FaqAdminRow,
  type ModuleAdminRow,
  type ModuleCategory,
} from "@/lib/modules";

/**
 * Server-side helpers for the Module admin APIs: rich-text sanitization and
 * row serialization. Client components import types from src/lib/modules.ts.
 */

export const MODULE_DESCRIPTION_ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "em",
  "b",
  "i",
  "ul",
  "ol",
  "li",
  "h2",
  "h3",
  "h4",
  "a",
  "blockquote",
] as const;

/**
 * Strips everything except a small rich-text whitelist. Links always get
 * rel="noopener noreferrer". Idempotent, so re-sanitizing stored HTML is safe.
 */
export function sanitizeModuleDescription(html: string): string {
  return sanitizeHtml(html ?? "", {
    allowedTags: [...MODULE_DESCRIPTION_ALLOWED_TAGS],
    allowedAttributes: { a: ["href", "target", "rel"] },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
    allowedSchemes: ["http", "https", "mailto"],
    disallowedTagsMode: "discard",
  });
}

/** Plain-text extract of (already sanitized) HTML for SEO/fallback use. */
export function descriptionTextOf(html: string): string {
  return htmlToText(html);
}

/** Safely parses the JSON string[] columns (features / keyFeatures). */
export function parseStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function asCategory(value: string): ModuleCategory {
  return (MODULE_CATEGORIES as readonly string[]).includes(value) ? (value as ModuleCategory) : "CORE";
}

export function serializeModule(row: Module, faqCount = 0): ModuleAdminRow {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: asCategory(row.category),
    order: row.order,
    tagline: row.tagline,
    description: row.description,
    descriptionText: row.descriptionText,
    features: parseStringArray(row.features),
    keyFeatures: parseStringArray(row.keyFeatures),
    iconPath: row.iconPath,
    imagePath: row.imagePath,
    imageAlt: row.imageAlt,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    published: row.published,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    faqCount,
  };
}

export function serializeFaq(row: Faq): FaqAdminRow {
  return {
    id: row.id,
    question: row.question,
    answer: row.answer,
    scope: row.scope === "MODULE" ? "MODULE" : "GLOBAL",
    moduleSlug: row.moduleSlug,
    order: row.order,
  };
}
