import { Prisma, type NewsletterSubscriber } from "@prisma/client";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/api-helpers";
import {
  LEAD_SORT_FIELDS,
  LEAD_TYPES,
  LEAD_TYPE_META,
  isLeadStatus,
  isLeadType,
  type LeadRow,
  type LeadType,
} from "@/components/admin/leads/shared";

/**
 * Server-side helpers shared by /api/admin/leads, /api/admin/leads/[id] and
 * /api/admin/leads/export: query-param parsing (with strict whitelists),
 * per-type Prisma where builders, sorting and serialization.
 */

export type DemoWithAssignee = Prisma.DemoRequestGetPayload<{
  include: { assignee: { select: { id: true; name: true } } };
}>;
export type ContactWithAssignee = Prisma.ContactMessageGetPayload<{
  include: { assignee: { select: { id: true; name: true } } };
}>;
export type NewsletterRow = NewsletterSubscriber;

export interface LeadListParams {
  type: LeadType;
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  country?: string;
  hospitalType?: string;
  institutionSize?: string;
  assignee?: string;
  sort: string;
  order: "asc" | "desc";
  from?: Date;
  to?: Date;
}

function positiveInt(value: string | null, fallback: number, max?: number): number {
  if (value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return fallback;
  const int = Math.floor(n);
  return max ? Math.min(max, int) : int;
}

/** Date-only strings ("2026-01-31") become start-of-day for `from`. */
function parseFromDate(raw: string): Date {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00.000Z` : raw;
  return new Date(iso);
}

/** Date-only strings become end-of-day for `to` so the whole day is included. */
function parseToDate(raw: string): Date {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59:59.999Z` : raw;
  return new Date(iso);
}

/**
 * Parses the shared list/export query params. Throws ApiError(422) for
 * unknown enum values (type, status, sort, order) — never falls back on
 * attacker-controlled input.
 */
export function parseLeadListParams(searchParams: URLSearchParams): LeadListParams {
  const type = searchParams.get("type");
  if (!isLeadType(type)) {
    throw new ApiError(422, "type must be one of: demo, contact, newsletter", "VALIDATION");
  }

  const status = searchParams.get("status");
  if (status && !isLeadStatus(status)) {
    throw new ApiError(422, `Unknown status: ${status}`, "VALIDATION");
  }

  const sort = searchParams.get("sort") ?? "createdAt";
  if (!(LEAD_SORT_FIELDS as readonly string[]).includes(sort)) {
    throw new ApiError(422, `Unknown sort field: ${sort}`, "VALIDATION");
  }

  const orderRaw = searchParams.get("order") ?? "desc";
  if (orderRaw !== "asc" && orderRaw !== "desc") {
    throw new ApiError(422, "order must be asc or desc", "VALIDATION");
  }

  const fromRaw = searchParams.get("from") ?? "";
  const toRaw = searchParams.get("to") ?? "";
  let from: Date | undefined;
  let to: Date | undefined;
  if (fromRaw) {
    from = parseFromDate(fromRaw);
    if (Number.isNaN(from.getTime())) throw new ApiError(422, "Invalid from date", "VALIDATION");
  }
  if (toRaw) {
    to = parseToDate(toRaw);
    if (Number.isNaN(to.getTime())) throw new ApiError(422, "Invalid to date", "VALIDATION");
  }

  return {
    type,
    page: positiveInt(searchParams.get("page"), 1),
    pageSize: positiveInt(searchParams.get("pageSize"), 10, 100),
    search: searchParams.get("search")?.trim() || undefined,
    status: status || undefined,
    country: searchParams.get("country")?.trim() || undefined,
    hospitalType: searchParams.get("hospitalType")?.trim() || undefined,
    institutionSize: searchParams.get("institutionSize")?.trim() || undefined,
    assignee: searchParams.get("assignee")?.trim() || undefined,
    sort,
    order: orderRaw,
    from,
    to,
  };
}

const SORT_FIELD_BY_TYPE: Record<LeadType, Record<string, string>> = {
  demo: {
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    organization: "organization",
    email: "email",
    status: "status",
    name: "firstName",
  },
  contact: {
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    organization: "firstName",
    email: "email",
    status: "status",
    name: "firstName",
  },
  newsletter: {
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    organization: "email",
    email: "email",
    status: "status",
    name: "email",
  },
};

/** orderBy for the given type (stable: ties broken by id). */
export function leadOrderBy(type: LeadType, sort: string, order: "asc" | "desc") {
  const field = SORT_FIELD_BY_TYPE[type][sort] ?? "createdAt";
  return [{ [field]: order }, { id: order }];
}

function dateFilter(params: LeadListParams): { gte?: Date; lte?: Date } | undefined {
  if (!params.from && !params.to) return undefined;
  return {
    ...(params.from ? { gte: params.from } : {}),
    ...(params.to ? { lte: params.to } : {}),
  };
}

function assigneeFilter(params: LeadListParams): string | null | undefined {
  if (!params.assignee) return undefined;
  return params.assignee === "unassigned" ? null : params.assignee;
}

export function buildDemoWhere(params: LeadListParams): Prisma.DemoRequestWhereInput {
  const where: Prisma.DemoRequestWhereInput = {};
  if (params.status) where.status = params.status;
  const createdAt = dateFilter(params);
  if (createdAt) where.createdAt = createdAt;
  const assignee = assigneeFilter(params);
  if (assignee !== undefined) where.assigneeId = assignee;
  if (params.search) {
    where.OR = [
      { email: { contains: params.search } },
      { organization: { contains: params.search } },
      { firstName: { contains: params.search } },
      { lastName: { contains: params.search } },
      { phone: { contains: params.search } },
    ];
  }
  if (params.country) where.country = params.country;
  if (params.hospitalType) where.hospitalType = params.hospitalType;
  if (params.institutionSize) where.institutionSize = params.institutionSize;
  return where;
}

export function buildContactWhere(params: LeadListParams): Prisma.ContactMessageWhereInput {
  const where: Prisma.ContactMessageWhereInput = {};
  if (params.status) where.status = params.status;
  const createdAt = dateFilter(params);
  if (createdAt) where.createdAt = createdAt;
  const assignee = assigneeFilter(params);
  if (assignee !== undefined) where.assigneeId = assignee;
  if (params.search) {
    where.OR = [
      { email: { contains: params.search } },
      { firstName: { contains: params.search } },
      { lastName: { contains: params.search } },
      { message: { contains: params.search } },
    ];
  }
  return where;
}

export function buildNewsletterWhere(params: LeadListParams): Prisma.NewsletterSubscriberWhereInput {
  const where: Prisma.NewsletterSubscriberWhereInput = {};
  if (params.status) where.status = params.status;
  const createdAt = dateFilter(params);
  if (createdAt) where.createdAt = createdAt;
  if (params.search) {
    where.OR = [{ email: { contains: params.search } }];
  }
  return where;
}

// ---------------------------------------------------------------------------
// Serialization (dates → ISO strings)
// ---------------------------------------------------------------------------

export function serializeDemo(d: DemoWithAssignee): LeadRow {
  return {
    id: d.id,
    type: "demo",
    firstName: d.firstName,
    lastName: d.lastName,
    email: d.email,
    phone: d.phone,
    country: d.country,
    address: d.address,
    organization: d.organization,
    institutionSize: d.institutionSize,
    hospitalType: d.hospitalType,
    message: d.message,
    status: d.status as LeadRow["status"],
    assigneeId: d.assigneeId,
    assignee: d.assignee ? { id: d.assignee.id, name: d.assignee.name } : null,
    source: d.source,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  };
}

export function serializeContact(c: ContactWithAssignee): LeadRow {
  return {
    id: c.id,
    type: "contact",
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone,
    message: c.message,
    status: c.status as LeadRow["status"],
    assigneeId: c.assigneeId,
    assignee: c.assignee ? { id: c.assignee.id, name: c.assignee.name } : null,
    source: c.source,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export function serializeNewsletter(n: NewsletterRow): LeadRow {
  return {
    id: n.id,
    type: "newsletter",
    email: n.email,
    status: n.status as LeadRow["status"],
    source: n.source,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Single-lead lookup (type given via query param, or detected)
// ---------------------------------------------------------------------------

export type FoundLead =
  | { type: "demo"; lead: DemoWithAssignee }
  | { type: "contact"; lead: ContactWithAssignee }
  | { type: "newsletter"; lead: NewsletterRow };

export async function findLeadById(id: string, typeHint?: string | null): Promise<FoundLead | null> {
  let hint: LeadType | undefined;
  if (typeHint) {
    if (!isLeadType(typeHint)) {
      throw new ApiError(422, "type must be one of: demo, contact, newsletter", "VALIDATION");
    }
    hint = typeHint;
  }

  const check = async (t: LeadType): Promise<FoundLead | null> => {
    switch (t) {
      case "demo": {
        const lead = await db.demoRequest.findUnique({
          where: { id },
          include: { assignee: { select: { id: true, name: true } } },
        });
        return lead ? { type: "demo", lead } : null;
      }
      case "contact": {
        const lead = await db.contactMessage.findUnique({
          where: { id },
          include: { assignee: { select: { id: true, name: true } } },
        });
        return lead ? { type: "contact", lead } : null;
      }
      default: {
        const lead = await db.newsletterSubscriber.findUnique({ where: { id } });
        return lead ? { type: "newsletter", lead } : null;
      }
    }
  };

  if (hint) {
    return check(hint);
  }
  for (const t of LEAD_TYPES) {
    const found = await check(t);
    if (found) return found;
  }
  return null;
}

export function serializeFound(found: FoundLead): LeadRow {
  switch (found.type) {
    case "demo":
      return serializeDemo(found.lead);
    case "contact":
      return serializeContact(found.lead);
    default:
      return serializeNewsletter(found.lead);
  }
}

export function leadTypeEntity(type: LeadType): string {
  return LEAD_TYPE_META[type].entity;
}

export function leadNoteType(type: LeadType): "DEMO" | "CONTACT" | "NEWSLETTER" {
  return LEAD_TYPE_META[type].noteType;
}
