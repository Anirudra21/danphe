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

  test("rejects empty company name", () => {
    expect(settingsSchema.safeParse({ ...valid, companyName: "" }).success).toBe(false);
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

// ---------------------------------------------------------------------------
// Page content registry (admin "Pages" module)
// ---------------------------------------------------------------------------

import { PAGES, getSectionDef, ALL_SECTION_KEYS } from "@/lib/page-content";
import { sectionContentSchema } from "@/lib/page-validation";

describe("page content registry", () => {
  test("every page has a unique key, path and at least one section", () => {
    const keys = PAGES.map((p) => p.key);
    const paths = PAGES.map((p) => p.path);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of PAGES) expect(p.sections.length).toBeGreaterThan(0);
  });

  test("section keys are globally unique and prefixed with their page key", () => {
    expect(new Set(ALL_SECTION_KEYS).size).toBe(ALL_SECTION_KEYS.length);
    for (const page of PAGES) {
      for (const s of page.sections) expect(s.key.startsWith(`${page.key}.`)).toBe(true);
    }
  });

  test("every section's defaults align with its declared fields", () => {
    for (const page of PAGES) {
      for (const s of page.sections) {
        const fieldKeys = s.fields.map((f) => f.key);
        for (const [key, value] of Object.entries(s.defaults)) {
          // defaults may only reference declared fields (or nothing else)
          expect(fieldKeys).toContain(key);
          // lines fields default to arrays, everything else to scalars
          const field = s.fields.find((f) => f.key === key)!;
          if (field.type === "lines") expect(Array.isArray(value)).toBe(true);
          if (field.type === "object-list") {
            expect(Array.isArray(value)).toBe(true);
            for (const item of value as Record<string, unknown>[]) {
              for (const subKey of Object.keys(item)) {
                expect(field.fields.map((f) => f.key)).toContain(subKey);
              }
            }
          }
        }
      }
    }
  });

  test("unknown section keys have no schema", () => {
    expect(getSectionDef("nope.nada")).toBeUndefined();
    expect(sectionContentSchema("nope.nada")).toBeNull();
  });

  test("registry defaults validate against their zod schema", () => {
    for (const key of ALL_SECTION_KEYS) {
      const schema = sectionContentSchema(key);
      const def = getSectionDef(key)!;
      expect(schema).not.toBeNull();
      const result = schema!.safeParse(def.defaults);
      if (!result.success) {
        throw new Error(
          `Section ${key} defaults fail validation: ${result.error.issues
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .join("; ")}`
        );
      }
    }
  });
});

describe("page section validation", () => {
  test("accepts a valid hero payload and strips nothing", () => {
    const schema = sectionContentSchema("company.hero")!;
    const ok = schema.safeParse({
      title: ["Line one", "Line two"],
      subtitle: "A subtitle",
    });
    expect(ok.success).toBe(true);
  });

  test("rejects unknown keys (strict object)", () => {
    const schema = sectionContentSchema("company.hero")!;
    expect(schema.safeParse({ title: ["x"], subtitle: "y", bogus: 1 }).success).toBe(false);
  });

  test("rejects non-array lines values", () => {
    const schema = sectionContentSchema("company.support")!;
    expect(
      schema.safeParse({ heading: "H", body: "B", lead: "L", items: "not-an-array", image: "", imageAlt: "" }).success
    ).toBe(false);
  });

  test("rejects object-list items with wrong shapes", () => {
    const schema = sectionContentSchema("company.pillars")!;
    expect(
      schema.safeParse({ heading: "H", subtitle: "S", stats: [{ value: "twelve", label: "L", suffix: "" }] }).success
    ).toBe(false);
  });

  test("enforces object-list max length", () => {
    const schema = sectionContentSchema("contact.cards")!;
    const cards = Array.from({ length: 7 }, (_, i) => ({ title: `T${i}`, email: "a@b.co", phone: "+977" }));
    expect(schema.safeParse({ cards }).success).toBe(false);
  });
});

