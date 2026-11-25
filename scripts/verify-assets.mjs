#!/usr/bin/env node
/**
 * Asset verification script.
 *
 * 1. Scans src/ for any remote http(s) image/asset URLs (hotlinking check).
 * 2. Extracts every local /images, /fonts, /downloads, /favicon reference from src/
 *    and confirms the file exists in public/ with a non-zero size.
 *
 * Exits non-zero when anything is missing or remote.
 *
 * Usage: node scripts/verify-assets.mjs
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SRC = path.join(ROOT, "src");
const PUBLIC = path.join(ROOT, "public");

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (/\.(tsx?|jsx?|css|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = await walk(SRC);
const source = [];
for (const f of files) source.push({ file: f, content: await readFile(f, "utf8") });

const problems = [];

// --- 1. Remote asset URLs (images / fonts / media) ---
const remotePattern = /https?:\/\/[^\s"'`)]+\.(png|jpe?g|svg|webp|gif|ico|woff2?|ttf|mp4|mp3|pdf)/gi;
for (const { file, content } of source) {
  const matches = content.match(remotePattern);
  if (matches) {
    for (const m of matches) problems.push(`REMOTE asset URL: ${m} (in ${path.relative(ROOT, file)})`);
  }
}

// --- 2. Local public asset references must exist ---
const localPattern = /["'(]\/((?:images|fonts|downloads|textures)\/[^\s"'")]+\.[a-zA-Z0-9]+|favicon\.ico)["')]/g;
const referenced = new Set();
for (const { content } of source) {
  for (const m of content.matchAll(localPattern)) {
    referenced.add(`/${m[1]}`);
  }
}

for (const ref of referenced) {
  const p = path.join(PUBLIC, ref.slice(1));
  if (!existsSync(p)) {
    problems.push(`MISSING public asset: ${ref} (file does not exist)`);
    continue;
  }
  const st = await stat(p);
  if (st.size === 0) problems.push(`EMPTY public asset: ${ref} (zero bytes)`);
}

// --- 3. Static files referenced from next.config-level metadata (og image etc.) ---
const ogImage = "/images/og/og-image.png";
if (!existsSync(path.join(PUBLIC, ogImage.slice(1)))) {
  problems.push(`MISSING public asset: ${ogImage}`);
}

console.log(`Scanned ${files.length} source files, found ${referenced.size} local asset references.`);
if (problems.length) {
  console.error("\n✗ Asset verification FAILED:");
  for (const p of problems) console.error("  " + p);
  process.exit(1);
} else {
  console.log("✓ All assets are local and present with non-zero size. No remote image URLs found.");
}
