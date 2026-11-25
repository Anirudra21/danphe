import { z } from "zod";
import { MODULE_SLUG_PATTERN, faqPairSchema } from "@/lib/modules";

/**
 * Isomorphic FAQ validation shared by the admin FAQ APIs and the client
 * managers (module-scoped FAQs reuse faqPairSchema from src/lib/modules.ts).
 */

export const FAQ_SCOPES = ["GLOBAL", "MODULE"] as const;
export type FaqScope = (typeof FAQ_SCOPES)[number];

const moduleSlugField = z
  .string()
  .trim()
  .min(1, "moduleSlug is required for module-scoped FAQs")
  .max(120, "moduleSlug must be 120 characters or fewer")
  .regex(MODULE_SLUG_PATTERN, "moduleSlug has an invalid format");

/** Create payload for a standalone FAQ (global or module scope). */
export const faqCreateSchema = z
  .object({
    ...faqPairSchema.shape,
    scope: z.enum(FAQ_SCOPES).default("GLOBAL"),
    moduleSlug: moduleSlugField.nullable().default(null),
  })
  .superRefine((data, ctx) => {
    if (data.scope === "MODULE" && !data.moduleSlug) {
      ctx.addIssue({
        code: "custom",
        path: ["moduleSlug"],
        message: "moduleSlug is required for module-scoped FAQs",
      });
    }
  });

export type FaqCreateInput = z.infer<typeof faqCreateSchema>;

/** Update payload (partial). */
export const faqUpdateSchema = z
  .object({
    question: faqPairSchema.shape.question.optional(),
    answer: faqPairSchema.shape.answer.optional(),
    moduleSlug: moduleSlugField.nullable().optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: "Provide at least one field to update",
  });

export type FaqUpdateInput = z.infer<typeof faqUpdateSchema>;
