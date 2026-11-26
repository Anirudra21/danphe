import type { SectionField } from "@/lib/page-content";

/** Row shape for editable page sections (admin list pages). */
export interface SectionRow {
  id: string;
  key: string;
  content: Record<string, unknown>;
  visible: boolean;
  order: number;
  updatedAt: string;
}

export interface TeamRow {
  id: string;
  name: string;
  role: string;
  photo: string;
  order: number;
  active: boolean;
}

export interface JobRow {
  id: string;
  title: string;
  department: string;
  location: string;
  type: string;
  description: string;
  email: string;
  order: number;
  active: boolean;
}

export interface NewsRow {
  id: string;
  title: string;
  date: string;
  author: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  link: string;
  order: number;
  active: boolean;
}

export const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship"] as const;

/** Order-insensitive JSON comparison so key order never fakes a "dirty" flag. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}

export function formatIssues(issues: { path: (string | number)[]; message: string }[]): string {
  return issues
    .slice(0, 3)
    .map((i) => `${i.path.length > 0 ? `${i.path.join(".")}: ` : ""}${i.message}`)
    .join(" • ");
}

/**
 * Coerces a UI draft (strings from inputs) into the API payload: number fields
 * become numbers, lines fields keep string arrays (empty lines filtered).
 */
export function coerceDraft(fields: SectionField[], draft: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    const v = draft[field.key];
    switch (field.type) {
      case "number":
        if (typeof v === "number") out[field.key] = v;
        else if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) out[field.key] = Number(v);
        else out[field.key] = 0;
        break;
      case "lines":
        out[field.key] = Array.isArray(v)
          ? v.map((s) => String(s).trim()).filter((s) => s !== "")
          : typeof v === "string"
            ? v.split("\n").map((s) => s.trim()).filter((s) => s !== "")
            : [];
        break;
      case "object-list":
        out[field.key] = Array.isArray(v)
          ? v.map((item) => coerceDraft(field.fields, item as Record<string, unknown>))
          : [];
        break;
      default:
        out[field.key] = typeof v === "string" ? v : v ?? "";
    }
  }
  return out;
}

/** Lines value as an editable newline-joined string. */
export function linesToText(v: unknown): string {
  if (Array.isArray(v)) return v.map((s) => String(s)).join("\n");
  return typeof v === "string" ? v : "";
}

export function str(v: unknown): string {
  return typeof v === "string" ? v : v === undefined || v === null ? "" : String(v);
}
