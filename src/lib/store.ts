import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * Simple local JSON store for form submissions.
 * Data lives in db/submissions.json — each collection is an array of records.
 */

const DB_DIR = path.join(process.cwd(), "db");
const DB_FILE = path.join(DB_DIR, "submissions.json");

type StoreShape = {
  contacts: Record<string, unknown>[];
  demos: Record<string, unknown>[];
  subscribers: Record<string, unknown>[];
};

const EMPTY: StoreShape = { contacts: [], demos: [], subscribers: [] };

async function readStore(): Promise<StoreShape> {
  try {
    if (!existsSync(DB_FILE)) return { ...EMPTY };
    const raw = await readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreShape>;
    return {
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      demos: Array.isArray(parsed.demos) ? parsed.demos : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    };
  } catch {
    return { ...EMPTY };
  }
}

/** Atomic write: temp file + rename so concurrent requests never corrupt the store. */
async function writeStore(store: StoreShape): Promise<void> {
  await mkdir(DB_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(store, null, 2), "utf8");
  await rename(tmp, DB_FILE);
}

export async function appendToCollection<K extends keyof StoreShape>(
  collection: K,
  record: Record<string, unknown>
): Promise<{ id: string; createdAt: string }> {
  const store = await readStore();
  const entry = { ...record, id: randomUUID(), createdAt: new Date().toISOString() };
  store[collection].push(entry);
  await writeStore(store);
  return { id: entry.id as string, createdAt: entry.createdAt as string };
}

/**
 * Optional email notification hook.
 * Set RESEND_API_KEY (and NOTIFY_EMAIL) in the environment to enable.
 * Without credentials, submissions are simply stored locally.
 */
export async function notifyByEmail(subject: string, body: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL || "info@danphehealth.com";
  if (!apiKey) {
    console.info(`[store] email notification skipped (no RESEND_API_KEY). Subject: ${subject}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || "Danphe Health Website <onboarding@resend.dev>",
        to: [to],
        subject,
        text: body,
      }),
    });
    if (!res.ok) {
      console.error(`[store] email notification failed: HTTP ${res.status}`);
    }
  } catch (err) {
    console.error("[store] email notification error:", err);
  }
}
