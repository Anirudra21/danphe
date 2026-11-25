import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import type { Workbook } from "exceljs";
import { db } from "@/lib/db";
import { ApiError, clientIp, handleApiError, requirePermission } from "@/lib/api-helpers";
import { writeAudit } from "@/lib/audit";
import {
  buildContactWhere,
  buildDemoWhere,
  buildNewsletterWhere,
  leadOrderBy,
  leadTypeEntity,
  parseLeadListParams,
  serializeContact,
  serializeDemo,
  serializeNewsletter,
} from "@/lib/leads";
import { type LeadRow, type LeadType } from "@/components/admin/leads/shared";

/**
 * GET /api/admin/leads/export?type=demo|contact|newsletter&format=csv|xlsx
 * Same filters as the list endpoint (minus pagination). CSV is built manually
 * (UTF-8 BOM, quoted fields, CRLF); XLSX uses exceljs with a styled header.
 */

const COLUMNS: Record<LeadType, string[]> = {
  demo: [
    "ID", "First Name", "Last Name", "Email", "Phone", "Country", "Address",
    "Organization", "Institution Size", "Hospital Type", "Message", "Status",
    "Assignee", "Source", "Created At", "Updated At",
  ],
  contact: [
    "ID", "First Name", "Last Name", "Email", "Phone", "Message", "Status",
    "Assignee", "Source", "Created At", "Updated At",
  ],
  newsletter: ["ID", "Email", "Status", "Source", "Created At", "Updated At"],
};

function rowValues(lead: LeadRow, type: LeadType): string[] {
  const assignee = lead.assignee?.name ?? "";
  const source = lead.source ?? "";
  if (type === "demo") {
    return [
      lead.id, lead.firstName ?? "", lead.lastName ?? "", lead.email, lead.phone ?? "",
      lead.country ?? "", lead.address ?? "", lead.organization ?? "",
      lead.institutionSize ?? "", lead.hospitalType ?? "", lead.message ?? "",
      lead.status, assignee, source, lead.createdAt, lead.updatedAt,
    ];
  }
  if (type === "contact") {
    return [
      lead.id, lead.firstName ?? "", lead.lastName ?? "", lead.email, lead.phone ?? "",
      lead.message ?? "", lead.status, assignee, source, lead.createdAt, lead.updatedAt,
    ];
  }
  return [lead.id, lead.email, lead.status, source, lead.createdAt, lead.updatedAt];
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

async function loadLeads(type: LeadType, params: ReturnType<typeof parseLeadListParams>): Promise<LeadRow[]> {
  const orderBy = leadOrderBy(type, params.sort, params.order);
  if (type === "demo") {
    const rows = await db.demoRequest.findMany({
      where: buildDemoWhere(params),
      orderBy: orderBy as unknown as Prisma.DemoRequestOrderByWithRelationInput[],
      include: { assignee: { select: { id: true, name: true } } },
    });
    return rows.map(serializeDemo);
  }
  if (type === "contact") {
    const rows = await db.contactMessage.findMany({
      where: buildContactWhere(params),
      orderBy: orderBy as unknown as Prisma.ContactMessageOrderByWithRelationInput[],
      include: { assignee: { select: { id: true, name: true } } },
    });
    return rows.map(serializeContact);
  }
  const rows = await db.newsletterSubscriber.findMany({
    where: buildNewsletterWhere(params),
    orderBy: orderBy as unknown as Prisma.NewsletterSubscriberOrderByWithRelationInput[],
  });
  return rows.map(serializeNewsletter);
}

/** exceljs is CommonJS — resolve the Workbook ctor from either export shape. */
async function createWorkbook(): Promise<Workbook> {
  const mod = (await import("exceljs")) as unknown as {
    Workbook?: new () => Workbook;
    default?: { Workbook?: new () => Workbook };
  };
  const ctor = mod.Workbook ?? mod.default?.Workbook;
  if (!ctor) throw new ApiError(500, "Excel export is unavailable", "INTERNAL");
  return new ctor();
}

export async function GET(request: Request) {
  try {
    const user = await requirePermission("leads:read");
    const searchParams = new URL(request.url).searchParams;
    const params = parseLeadListParams(searchParams);
    const format = searchParams.get("format") ?? "csv";
    if (format !== "csv" && format !== "xlsx") {
      throw new ApiError(422, "format must be csv or xlsx", "VALIDATION");
    }

    const leads = await loadLeads(params.type, params);
    const columns = COLUMNS[params.type];
    const values = leads.map((lead) => rowValues(lead, params.type));
    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `danphe-leads-${params.type}-${dateStr}.${format}`;

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "EXPORT",
      entity: leadTypeEntity(params.type),
      after: { count: leads.length, format },
      ip: clientIp(request),
    });

    if (format === "csv") {
      const lines = [columns.map(csvCell).join(",")];
      for (const row of values) lines.push(row.map(csvCell).join(","));
      const csv = `\uFEFF${lines.join("\r\n")}\r\n`;
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    const workbook = await createWorkbook();
    const sheet = workbook.addWorksheet(
      params.type === "demo" ? "Demo Requests" : params.type === "contact" ? "Contact Messages" : "Subscribers"
    );
    sheet.columns = columns.map((header) => ({ header, key: header, width: 18 }));
    for (const row of values) sheet.addRow(row);

    // Teal branded header row (bold white on #0d9488).
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0D9488" } };
      cell.alignment = { vertical: "middle", horizontal: "left" };
    });
    // Column widths from content (message can be long — cap at 60 chars).
    columns.forEach((header, idx) => {
      let maxLen = header.length + 4;
      for (const row of values) {
        const len = Math.min(row[idx]?.length ?? 0, 60);
        if (len > maxLen) maxLen = len;
      }
      sheet.getColumn(idx + 1).width = Math.min(60, Math.max(12, maxLen + 2));
    });
    sheet.views = [{ state: "frozen", ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    return handleApiError(err, request);
  }
}
