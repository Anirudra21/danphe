/**
 * Shared lead constants, types and small formatting helpers.
 * Pure TypeScript (no server or React imports) so the API routes and the
 * client components can both import it safely.
 */

export const LEAD_TYPES = ["demo", "contact", "newsletter"] as const;
export type LeadType = (typeof LEAD_TYPES)[number];

/** Status pipeline values — exact strings stored in the DB. */
export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "DEMO_SCHEDULED",
  "WON",
  "LOST",
  "SPAM",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_TYPE_META: Record<
  LeadType,
  { label: string; plural: string; entity: string; noteType: "DEMO" | "CONTACT" | "NEWSLETTER"; hasAssignee: boolean }
> = {
  demo: {
    label: "Demo Request",
    plural: "Demo Requests",
    entity: "DemoRequest",
    noteType: "DEMO",
    hasAssignee: true,
  },
  contact: {
    label: "Contact Message",
    plural: "Contact Messages",
    entity: "ContactMessage",
    noteType: "CONTACT",
    hasAssignee: true,
  },
  newsletter: {
    label: "Newsletter Subscriber",
    plural: "Newsletter Subscribers",
    entity: "NewsletterSubscriber",
    noteType: "NEWSLETTER",
    hasAssignee: false,
  },
};

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  DEMO_SCHEDULED: "Demo Scheduled",
  WON: "Won",
  LOST: "Lost",
  SPAM: "Spam",
};

/** Badge colors — teal/amber/emerald/rose/zinc families only (no blue/indigo). */
export const STATUS_BADGE_CLASSES: Record<LeadStatus, string> = {
  NEW: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300",
  CONTACTED: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  DEMO_SCHEDULED: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  WON: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  LOST: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  SPAM: "bg-muted text-muted-foreground",
};

/** Sort keys accepted by the API (whitelist). */
export const LEAD_SORT_FIELDS = [
  "createdAt",
  "updatedAt",
  "organization",
  "email",
  "status",
  "name",
] as const;
export type LeadSortField = (typeof LEAD_SORT_FIELDS)[number];

/** Assignee option shape used by the assignee filter / selects. */
export interface AssigneeOption {
  id: string;
  name: string;
  email: string;
}

/** Serialized lead row returned by /api/admin/leads (dates are ISO strings). */
export interface LeadRow {
  id: string;
  type: LeadType;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  country?: string;
  address?: string;
  organization?: string;
  institutionSize?: string;
  hospitalType?: string;
  message?: string;
  status: LeadStatus;
  assigneeId?: string | null;
  assignee?: { id: string; name: string } | null;
  source?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadNoteRow {
  id: string;
  authorId: string | null;
  authorEmail: string;
  body: string;
  createdAt: string;
}

/** GET /api/admin/leads response body. */
export interface LeadsListResponse {
  ok: boolean;
  total: number;
  page: number;
  pageSize: number;
  leads: LeadRow[];
}

/** GET /api/admin/leads/[id] response body. */
export interface LeadDetailResponse {
  ok: boolean;
  type: LeadType;
  lead: LeadRow;
  notes: LeadNoteRow[];
}

export function isLeadType(value: unknown): value is LeadType {
  return typeof value === "string" && (LEAD_TYPES as readonly string[]).includes(value);
}

export function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && (LEAD_STATUSES as readonly string[]).includes(value);
}

/** "Nov 5, 2026" style date (client-side only — rendered after fetch). */
export function formatLeadDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/** "Nov 5, 2026, 3:12 PM" style timestamp for notes. */
export function formatLeadDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Full display name for a lead ("Anita Sharma" / "anita@x.com"). */
export function leadDisplayName(lead: LeadRow): string {
  if (lead.firstName || lead.lastName) {
    return `${lead.firstName ?? ""} ${lead.lastName ?? ""}`.trim();
  }
  return lead.email;
}
