/**
 * Role-based access control for the Danphe Health admin.
 *
 *   SUPER_ADMIN - everything, including user management, settings, audit log
 *   EDITOR      - content only (modules, clients, testimonials, FAQs, homepage,
 *                 globe, pricing, downloads, media library)
 *   SALES       - leads only (demo requests, contact messages, subscribers)
 *
 * The UI hides unauthorized sections, but every API route re-checks with
 * requirePermission() - the UI is never the security boundary.
 */

export const ROLES = ["SUPER_ADMIN", "EDITOR", "SALES"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  EDITOR: "Editor",
  SALES: "Sales",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  SUPER_ADMIN: "Full access: content, SEO, leads, users, settings and the audit log",
  EDITOR: "Content management: modules, clients, testimonials, FAQs, homepage, pages, SEO, globe, pricing, downloads and media",
  SALES: "Leads management: demo requests, contact messages and newsletter subscribers",
};

export type Permission =
  | "dashboard:read"
  | "leads:read"
  | "leads:write"
  | "content:read"
  | "content:write"
  | "media:read"
  | "media:write"
  | "downloads:write"
  | "settings:read"
  | "settings:write"
  | "users:read"
  | "users:write"
  | "audit:read";

const MATRIX: Record<Role, Permission[]> = {
  SUPER_ADMIN: [
    "dashboard:read",
    "leads:read",
    "leads:write",
    "content:read",
    "content:write",
    "media:read",
    "media:write",
    "downloads:write",
    "settings:read",
    "settings:write",
    "users:read",
    "users:write",
    "audit:read",
  ],
  EDITOR: [
    "dashboard:read",
    "content:read",
    "content:write",
    "media:read",
    "media:write",
    "downloads:write",
  ],
  SALES: ["dashboard:read", "leads:read", "leads:write"],
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function can(role: unknown, permission: Permission): boolean {
  if (!isRole(role)) return false;
  return MATRIX[role].includes(permission);
}

export function permissionsFor(role: unknown): Permission[] {
  return isRole(role) ? [...MATRIX[role]] : [];
}

/** Canonical permission matrix, used by the README and the users UI. */
export const ROLE_MATRIX = MATRIX;
