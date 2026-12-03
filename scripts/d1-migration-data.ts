import { createHash } from "node:crypto";

export const expectedRowCounts = {
  AuditLog: 65,
  Client: 47,
  ContactMessage: 8,
  DemoRequest: 12,
  Download: 2,
  DownloadVersion: 0,
  Faq: 6,
  GlobeMarker: 11,
  HomeSection: 14,
  JobOpening: 2,
  LeadNote: 2,
  LoginAttempt: 27,
  MediaAsset: 62,
  Module: 15,
  NewsPost: 4,
  NewsletterSubscriber: 10,
  PageSection: 30,
  PageSeo: 13,
  PasswordResetToken: 0,
  PricingPlan: 2,
  RateLimitEvent: 4,
  SiteSetting: 24,
  TeamMember: 4,
  Testimonial: 5,
  User: 3,
} as const;

export function digestTableRows(
  columns: string[],
  rows: Record<string, unknown>[],
) {
  const serializedRows = rows
    .map((row) =>
      JSON.stringify(columns.map((column) => canonicalValue(row[column]))),
    )
    .sort();
  return createHash("sha256")
    .update(JSON.stringify(columns))
    .update("\n")
    .update(serializedRows.join("\n"))
    .digest("hex");
}

export function digestTables(tableDigests: Record<string, string>) {
  return createHash("sha256")
    .update(JSON.stringify(Object.fromEntries(Object.entries(tableDigests).sort())))
    .digest("hex");
}

function canonicalValue(value: unknown) {
  if (value instanceof Uint8Array) {
    return Buffer.from(value).toString("hex");
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  return value;
}
