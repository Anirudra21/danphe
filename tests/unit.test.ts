import { describe, expect, test } from "bun:test";
import {
  can,
  isRole,
  permissionsFor,
  ROLE_LABELS,
  ROLE_MATRIX,
  type Role,
} from "@/lib/rbac";
import { settingsSchema } from "@/lib/settings";
import { slugifyTitle, moduleCreateSchema, faqPairSchema } from "@/lib/modules";
import { faqCreateSchema } from "@/lib/faqs";
import { mediaUrl } from "@/components/admin/media-url";

/**
 * Unit tests for the admin security model and validation schemas.
 * (Integration tests against the running server live in integration.test.ts.)
 */

// ---------------------------------------------------------------------------
// RBAC matrix
// ---------------------------------------------------------------------------

describe("role-based access control", () => {
  const roles: Role[] = ["SUPER_ADMIN", "EDITOR", "SALES"];

  test("recognizes only the three defined roles", () => {
    for (const r of roles) expect(isRole(r)).toBe(true);
    expect(isRole("ADMIN")).toBe(false);
    expect(isRole("super_admin")).toBe(false);
    expect(isRole("")).toBe(false);
    expect(isRole(null)).toBe(false);
    expect(isRole(42)).toBe(false);
  });

  test("super admin can do everything", () => {
    for (const permission of ROLE_MATRIX.SUPER_ADMIN) {
      expect(can("SUPER_ADMIN", permission)).toBe(true);
    }
    expect(can("SUPER_ADMIN", "users:write")).toBe(true);
    expect(can("SUPER_ADMIN", "settings:write")).toBe(true);
    expect(can("SUPER_ADMIN", "audit:read")).toBe(true);
  });

  test("editor has content + media but never users, settings, leads or audit", () => {
    expect(can("EDITOR", "content:write")).toBe(true);
    expect(can("EDITOR", "media:write")).toBe(true);
    expect(can("EDITOR", "downloads:write")).toBe(true);
    expect(can("EDITOR", "leads:read")).toBe(false);
    expect(can("EDITOR", "leads:write")).toBe(false);
    expect(can("EDITOR", "users:read")).toBe(false);
    expect(can("EDITOR", "users:write")).toBe(false);
    expect(can("EDITOR", "settings:read")).toBe(false);
    expect(can("EDITOR", "settings:write")).toBe(false);
    expect(can("EDITOR", "audit:read")).toBe(false);
  });

  test("sales has leads only", () => {
    expect(can("SALES", "leads:read")).toBe(true);
    expect(can("SALES", "leads:write")).toBe(true);
    expect(can("SALES", "content:read")).toBe(false);
    expect(can("SALES", "content:write")).toBe(false);
    expect(can("SALES", "media:read")).toBe(false);
    expect(can("SALES", "users:write")).toBe(false);
  });

  test("every role can read the dashboard", () => {
    for (const r of roles) expect(can(r, "dashboard:read")).toBe(true);
  });

  test("unknown roles get no permissions", () => {
    expect(permissionsFor("HACKER")).toEqual([]);
    expect(can(undefined, "content:read")).toBe(false);
  });

  test("permissionsFor returns a copy (mutation-safe)", () => {
    const p = permissionsFor("EDITOR");
    p.push("users:write");
    expect(can("EDITOR", "users:write")).toBe(false);
  });

  test("all roles have labels", () => {
    for (const r of roles) expect(ROLE_LABELS[r].length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Settings schema
// ---------------------------------------------------------------------------

describe("settings schema", () => {
  const valid = {
    companyName: "Imark Digital Pvt. Ltd.",
    siteUrl: "https://danphehealth.com",
    tagline: "a complete solution",
    description: "Danphe Health HMIS",
    email: "info@danphehealth.com",
    phone: "+977-9852088004",
    phoneDisplay: "+977-9852088004",
    address: "Kathmandu",
    copyright: "2024 Imark",
    footerText: "",
    mapEmbed: "",
    logo: "/images/brand/logo.png",
    favicon: "/favicon.ico",
    socials: [
      { label: "Facebook", href: "https://www.facebook.com/DapheHealth", icon: "facebook" },
      { label: "LinkedIn", href: "#", icon: "linkedin" },
    ],
    maintenanceMode: false,
    seoTitle: "Danphe Health",
    seoDescription: "HIMS with EMR",
    ogImage: "/images/og/og-image.png",
  };

  test("accepts the seeded payload (including # placeholder socials)", () => {
    const r = settingsSchema.safeParse(valid);
    expect(r.success).toBe(true);
  });

  test("rejects invalid site URL", () => {
    expect(settingsSchema.safeParse({ ...valid, siteUrl: "not-a-url" }).success).toBe(false);
  });

  test("rejects invalid email", () => {
    expect(settingsSchema.safeParse({ ...valid, email: "nope" }).success).toBe(false);
  });

  test("rejects non-https map embed", () => {
    expect(settingsSchema.safeParse({ ...valid, mapEmbed: "javascript:alert(1)" }).success).toBe(false);
  });

  test("rejects unknown social icon", () => {
    expect(
      settingsSchema.safeParse({ ...valid, socials: [{ label: "X", href: "#", icon: "twitter" as never }] }).success
    ).toBe(false);
  });

  test("rejects empty company name and seo title", () => {
    expect(settingsSchema.safeParse({ ...valid, companyName: "" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...valid, seoTitle: "" }).success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Module + FAQ schemas
// ---------------------------------------------------------------------------

describe("module schemas", () => {
  test("slugifyTitle produces valid slugs", () => {
    expect(slugifyTitle("Patient Administration")).toBe("patient-administration");
    expect(slugifyTitle("  OPD   Management! ")).toBe("opd-management");
    expect(slugifyTitle("SSF Management")).toBe("ssf-management");
  });

  test("create schema enforces slug pattern and keyFeatures subset", () => {
    const base = {
      title: "Test Module",
      slug: "test-module",
      category: "CORE" as const,
      tagline: "tag",
      description: "<p>ok</p>",
      features: ["A", "B"],
      keyFeatures: ["A"],
      iconPath: "/images/modules/icons/test.svg",
      imagePath: "",
      imageAlt: "",
      seoTitle: null,
      seoDescription: null,
      published: true,
    };
    expect(moduleCreateSchema.safeParse(base).success).toBe(true);
    expect(moduleCreateSchema.safeParse({ ...base, slug: "Bad_Slug" }).success).toBe(false);
    expect(moduleCreateSchema.safeParse({ ...base, keyFeatures: ["C"] }).success).toBe(false);
  });

  test("faq pair schema enforces lengths", () => {
    expect(faqPairSchema.safeParse({ question: "QQ?", answer: "Long enough answer." }).success).toBe(true);
    expect(faqPairSchema.safeParse({ question: "", answer: "Long enough answer." }).success).toBe(false);
  });

  test("faq create schema requires moduleSlug for MODULE scope", () => {
    const base = { question: "QQQ?", answer: "A long enough answer.", scope: "GLOBAL" as const };
    expect(faqCreateSchema.safeParse(base).success).toBe(true);
    expect(faqCreateSchema.safeParse({ ...base, scope: "MODULE" as const }).success).toBe(false);
    expect(faqCreateSchema.safeParse({ ...base, scope: "MODULE" as const, moduleSlug: "pharmacy" }).success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Media URL resolution
// ---------------------------------------------------------------------------

describe("mediaUrl", () => {
  test("static paths pass through", () => {
    expect(mediaUrl("/images/brand/logo.png")).toBe("/images/brand/logo.png");
    expect(mediaUrl("/uploads/clients/x.webp")).toBe("/uploads/clients/x.webp");
  });
  test("storage keys resolve to the uploads mount", () => {
    expect(mediaUrl("brand/x.webp")).toBe("/uploads/brand/x.webp");
  });
  test("null-ish values return null", () => {
    expect(mediaUrl(null)).toBeNull();
    expect(mediaUrl(undefined)).toBeNull();
    expect(mediaUrl("")).toBeNull();
  });
});
