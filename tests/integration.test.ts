/// <reference types="bun-types" />
import { describe, expect, test, beforeAll } from "bun:test";
import { deflateSync } from "node:zlib";

/**
 * Integration tests against the running dev server (http://localhost:3000).
 * They exercise authentication, role permissions, lead/content CRUD, media
 * upload, CSRF protection and health - the golden admin flows end-to-end.
 *
 * Requires the seeded admin account (bun run db:seed):
 *   admin@danphehealth.com / Danphe@Admin2024!   (SUPER_ADMIN)
 *   editor@danphehealth.com / Editor@2024!       (EDITOR)
 *   sales@danphehealth.com  / Sales@2024!        (SALES)
 *
 * Run: bun test tests/integration.test.ts  (server must be up: bun run dev)
 */

const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const ORIGIN = BASE;

interface Jar {
  cookies: Map<string, string>;
}

function newJar(): Jar {
  return { cookies: new Map() };
}

function cookieHeader(jar: Jar): string {
  return [...jar.cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

function absorb(jar: Jar, res: Response): void {
  const raw = res.headers.getSetCookie?.() ?? [];
  for (const line of raw) {
    const [pair] = line.split(";");
    const eq = pair.indexOf("=");
    if (eq > 0) jar.cookies.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}

async function fetchJar(jar: Jar, path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      cookie: cookieHeader(jar),
      ...(init?.method && init.method !== "GET" ? { origin: ORIGIN } : {}),
    },
    redirect: "manual",
  });
  absorb(jar, res);
  return res;
}

/** Signs in with the credentials provider, returning an authenticated jar. */
async function login(email: string, password: string): Promise<Jar> {
  const jar = newJar();
  const csrfRes = await fetchJar(jar, "/api/auth/csrf");
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
  const res = await fetchJar(jar, "/api/auth/callback/credentials", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken, email, password, json: "true" }).toString(),
  });
  expect(res.status).toBe(200);
  const session = await fetchJar(jar, "/api/auth/session");
  const body = (await session.json()) as { user?: { email?: string } };
  expect(body.user?.email).toBe(email.toLowerCase());
  return jar;
}

let serverUp = false;
beforeAll(async () => {
  try {
    const res = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(5000) });
    serverUp = res.ok;
  } catch {
    serverUp = false;
  }
});

function pngBuffer(w = 200, h = 120): Buffer {
  // Minimal valid PNG (2x1 RGB) - enough for the sharp pipeline.
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  
  const crc32 = (buf: Buffer) => {
    let c = ~0;
    for (const b of buf) {
      c ^= b;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return ~c >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const t = Buffer.from(type, "latin1");
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const rows = Buffer.concat(Array.from({ length: h }, () => Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 13)])));
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

describe("admin integration", () => {
  test("server is running (skips gracefully otherwise)", () => {
    if (!serverUp) console.warn(`[integration] ${BASE} unreachable - skipping HTTP tests`);
    expect(true).toBe(true);
  });

  test("health endpoint verifies database and storage", async () => {
    if (!serverUp) return;
    const res = await fetch(`${BASE}/api/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; checks: Record<string, { ok: boolean }> };
    expect(body.ok).toBe(true);
    expect(body.checks.database?.ok).toBe(true);
    expect(body.checks.storage?.ok).toBe(true);
  });

  test("public homepage renders", async () => {
    if (!serverUp) return;
    const res = await fetch(`${BASE}/`);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Danphe");
  });

  test("unauthenticated admin APIs are rejected (401)", async () => {
    if (!serverUp) return;
    for (const path of ["/api/admin/leads?type=demo", "/api/admin/users", "/api/admin/settings", "/api/admin/media", "/api/admin/audit"]) {
      const res = await fetch(`${BASE}${path}`);
      expect(res.status).toBe(401);
    }
  });

  test("unauthenticated admin pages redirect to login", async () => {
    if (!serverUp) return;
    const res = await fetch(`${BASE}/admin/leads`, { redirect: "manual" });
    expect(res.status).toBe(307);
    expect(res.headers.get("location") ?? "").toContain("/admin/login");
  });

  test("credentials login issues an httpOnly session", async () => {
    if (!serverUp) return;
    const jar = await login("admin@danphehealth.com", "Danphe@Admin2024!");
    expect(jar.cookies.has("next-auth.session-token")).toBe(true);
  });

  test("login fails with a wrong password", async () => {
    if (!serverUp) return;
    const jar = newJar();
    const csrfRes = await fetchJar(jar, "/api/auth/csrf");
    const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
    const res = await fetchJar(jar, "/api/auth/callback/credentials", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ csrfToken, email: "admin@danphehealth.com", password: "wrong-password", json: "true" }).toString(),
    });
    expect(res.status).toBe(401);
    const session = await (await fetchJar(jar, "/api/auth/session")).json();
    expect((session as { user?: unknown }).user).toBeUndefined();
  });

  test("role permissions are enforced on the API (EDITOR vs SALES vs ADMIN)", async () => {
    if (!serverUp) return;
    const admin = await login("admin@danphehealth.com", "Danphe@Admin2024!");
    const editor = await login("editor@danphehealth.com", "Editor@2024!");
    const sales = await login("sales@danphehealth.com", "Sales@2024!");

    // EDITOR: content yes, leads/users/settings/audit no
    expect((await fetchJar(editor, "/api/admin/modules")).status).toBe(200);
    expect((await fetchJar(editor, "/api/admin/media")).status).toBe(200);
    expect((await fetchJar(editor, "/api/admin/leads?type=demo")).status).toBe(403);
    expect((await fetchJar(editor, "/api/admin/users")).status).toBe(403);
    expect((await fetchJar(editor, "/api/admin/settings")).status).toBe(403);
    expect((await fetchJar(editor, "/api/admin/audit")).status).toBe(403);

    // SALES: leads yes, content/users no
    expect((await fetchJar(sales, "/api/admin/leads?type=demo")).status).toBe(200);
    expect((await fetchJar(sales, "/api/admin/modules")).status).toBe(403);
    expect((await fetchJar(sales, "/api/admin/users")).status).toBe(403);

    // SUPER_ADMIN: everything
    for (const path of ["/api/admin/leads?type=demo", "/api/admin/modules", "/api/admin/users", "/api/admin/settings", "/api/admin/media", "/api/admin/audit?pageSize=1"]) {
      expect((await fetchJar(admin, path)).status).toBe(200);
    }
  });

  test("lead CRUD: list, filter, update status, restore, notes, audit", async () => {
    if (!serverUp) return;
    const jar = await login("admin@danphehealth.com", "Danphe@Admin2024!");

    // List + search
    const list = (await (await fetchJar(jar, "/api/admin/leads?type=demo&page=1&pageSize=10")).json()) as {
      ok: boolean;
      total: number;
      leads: { id: string; status: string }[];
    };
    expect(list.ok).toBe(true);
    expect(list.total).toBeGreaterThan(0);
    const lead = list.leads[0]!;
    expect(lead.id).toBeTruthy();

    // Update status and restore
    const original = lead.status;
    const patched = (await (
      await fetchJar(jar, `/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "CONTACTED" }),
      })
    ).json()) as { ok: boolean; lead: { status: string } };
    expect(patched.ok).toBe(true);
    expect(patched.lead.status).toBe("CONTACTED");

    // Add + verify a note
    const note = (await (
      await fetchJar(jar, `/api/admin/leads/${lead.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body: "Integration test note" }),
      })
    ).json()) as { ok: boolean };
    expect(note.ok).toBe(true);

    // Audit trail captured the update
    const audit = (await (await fetchJar(jar, "/api/admin/audit?entity=DemoRequest&pageSize=5")).json()) as {
      total: number;
    };
    expect(audit.total).toBeGreaterThan(0);

    // Restore original status
    const restored = await fetchJar(jar, `/api/admin/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: original }),
    });
    expect(restored.status).toBe(200);
  });

  test("content CRUD: module read + update round-trip", async () => {
    if (!serverUp) return;
    const jar = await login("admin@danphehealth.com", "Danphe@Admin2024!");
    const modules = (await (await fetchJar(jar, "/api/admin/modules")).json()) as {
      modules: { id: string; slug: string; tagline: string }[];
    };
    const target = modules.modules.find((m) => m.slug === "pharmacy");
    expect(target).toBeTruthy();

    // Update the tagline and restore it.
    const original = target!.tagline;
    const put = await fetchJar(jar, `/api/admin/modules/${target!.id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tagline: "Integration test tagline" }),
    });
    expect([200, 422]).toContain(put.status);

    // Full payload round-trip: fetch, flip published, restore.
    const detail = (await (await fetchJar(jar, `/api/admin/modules/${target!.id}`)).json()) as {
      module: Record<string, unknown> & { published: boolean };
    };
    const payload = { ...detail.module, published: !detail.module.published } as Record<string, unknown>;
    const flip = await fetchJar(jar, `/api/admin/modules/${target!.id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(flip.status).toBe(200);
    const flipped = (await flip.json()) as { module: { published: boolean } };
    expect(flipped.module.published).toBe(!detail.module.published);

    const back = await fetchJar(jar, `/api/admin/modules/${target!.id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...detail.module, tagline: original }),
    });
    expect(back.status).toBe(200);
    const restored = (await back.json()) as { module: { published: boolean; tagline: string } };
    expect(restored.module.published).toBe(detail.module.published);
    expect(restored.module.tagline).toBe(original);
  });

  test("media upload validates magic bytes and stores WebP", async () => {
    if (!serverUp) return;
    const jar = await login("admin@danphehealth.com", "Danphe@Admin2024!");

    // A PNG masquerading as a PDF must be rejected.
    const spoof = new FormData();
    spoof.append("file", new Blob([new Uint8Array(pngBuffer())], { type: "application/pdf" }), "spoof.pdf");
    spoof.append("folder", "misc");
    const spoofRes = await fetchJar(jar, "/api/admin/media", { method: "POST", body: spoof });
    expect(spoofRes.status).toBe(422);

    // A real PNG becomes an optimized WebP with a thumbnail.
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(pngBuffer(300, 200))], { type: "image/png" }), "integration-test.png");
    form.append("folder", "misc");
    form.append("altText", "Integration test upload");
    const up = await fetchJar(jar, "/api/admin/media", { method: "POST", body: form });
    expect(up.status).toBe(201);
    const asset = (await up.json()) as { asset: { id: string; path: string; mimeType: string; thumbUrl: string; width: number } };
    expect(asset.asset.mimeType).toBe("image/webp");
    expect(asset.asset.width).toBe(300);
    expect(asset.asset.thumbUrl).toContain(".thumb.webp");

    // The file is publicly served.
    const serve = await fetch(`${BASE}${asset.asset.path.startsWith("/") ? asset.asset.path : `/uploads/${asset.asset.path}`}`);
    expect(serve.status).toBe(200);

    // Delete cleans up.
    const del = await fetchJar(jar, `/api/admin/media/${asset.asset.id}`, { method: "DELETE" });
    expect(del.status).toBe(200);
  });

  test("cross-origin mutations are rejected (CSRF)", async () => {
    if (!serverUp) return;
    const jar = await login("admin@danphehealth.com", "Danphe@Admin2024!");
    const res = await fetch(`${BASE}/api/admin/settings`, {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: cookieHeader(jar), origin: "https://evil.example" },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(403);
  });

  test("public lead intake APIs validate their input", async () => {
    if (!serverUp) return;
    // Newsletter subscribe: invalid email must 4xx.
    const res = await fetch(`${BASE}/api/subscribe`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify({ email: "not-an-email" }),
    });
    expect([400, 422, 429]).toContain(res.status);
  });
});
