import { z } from "zod";
import type { SectionField } from "@/lib/page-content";
import { getSectionDef } from "@/lib/page-content";

/**
 * Zod schemas derived from the page-content field registry, so the API, the
 * admin form and the public renderer all agree on the exact shape.
 */

function fieldSchema(field: SectionField): z.ZodTypeAny {
  switch (field.type) {
    case "text":
      return z
        .string()
        .trim()
        .max(field.maxLength ?? 500)
        .refine((v) => !field.required || v !== "", {
          message: `${field.label} is required`,
        });
    case "textarea":
      return z
        .string()
        .trim()
        .max(field.maxLength ?? 5000)
        .refine((v) => !field.required || v !== "", {
          message: `${field.label} is required`,
        });
    case "lines":
      return z
        .array(z.string().trim().min(1).max(2000))
        .max(field.max ?? 50);
    case "number":
      return z
        .number()
        .min(field.min ?? Number.MIN_SAFE_INTEGER)
        .max(field.max ?? Number.MAX_SAFE_INTEGER);
    case "image":
      return z.string().trim().max(1000);
    case "object-list": {
      const shape: Record<string, z.ZodTypeAny> = {};
      for (const sub of field.fields) {
        shape[sub.key] = fieldSchema(sub);
      }
      let arr = z.array(z.object(shape).strict());
      if (field.min) arr = arr.min(field.min, `Keep at least ${field.min} item(s)`);
      if (field.max) arr = arr.max(field.max, `At most ${field.max} item(s)`);
      return arr;
    }
  }
}

/** Full content schema for one section (all registry fields, strict). */
export function sectionContentSchema(sectionKey: string): z.ZodTypeAny | null {
  const def = getSectionDef(sectionKey);
  if (!def) return null;
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of def.fields) {
    shape[field.key] = fieldSchema(field);
  }
  return z.object(shape).strict();
}
