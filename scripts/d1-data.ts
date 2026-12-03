import { Database } from "bun:sqlite";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  digestTableRows,
  digestTables,
  expectedRowCounts,
} from "./d1-migration-data";

type WranglerResult = {
  results: Record<string, unknown>[];
  success: boolean;
};

const action = process.argv[2];
const target = process.argv[3];

if (
  (action !== "import" && action !== "verify") ||
  (target !== "local" && target !== "remote")
) {
  throw new Error("Usage: bun scripts/d1-data.ts <import|verify> <local|remote>");
}

const targetFlag = target === "local" ? "--local" : "--remote";
const names = Object.keys(expectedRowCounts);
const root = join(import.meta.dir, "..");
const sourcePath = join(root, "db", "custom.db");
const importFile = join(root, "db", "d1-data-import.sql");
const countQuery = `SELECT ${names
  .map(
    (name) =>
      `(SELECT COUNT(*) FROM ${quoteIdentifier(name)}) AS ${quoteIdentifier(name)}`,
  )
  .join(", ")}`;

if (action === "import") {
  if (!existsSync(importFile)) {
    throw new Error("Run `bun run db:d1:export` before importing.");
  }

  const existingCounts = readCounts();
  const populated = Object.entries(existingCounts).filter(([, count]) => count !== 0);
  if (populated.length > 0) {
    throw new Error(
      `D1 import refused: target tables are not empty (${populated.map(([name]) => name).join(", ")}).`,
    );
  }

  runWrangler([
    "d1",
    "execute",
    "danphehealthdb",
    targetFlag,
    "--file",
    importFile,
    "--json",
  ]);
}

const counts = readCounts();
const mismatches = Object.entries(expectedRowCounts).filter(
  ([name, expected]) => counts[name] !== expected,
);
if (mismatches.length > 0) {
  throw new Error(
    `D1 count verification failed: ${mismatches.map(([name, expected]) => `${name} expected ${expected}, found ${counts[name]}`).join("; ")}`,
  );
}

const foreignKeyRows = runWrangler([
  "d1",
  "execute",
  "danphehealthdb",
  targetFlag,
  "--command",
  "PRAGMA foreign_key_check",
  "--json",
]);
if (foreignKeyRows.length > 0) {
  throw new Error(`D1 has ${foreignKeyRows.length} foreign-key violation(s).`);
}

const exportContents = readFileSync(importFile, "utf8");
const expectedDigest = exportContents.match(/^-- source-data-sha256: ([a-f0-9]{64})$/m)?.[1];
if (!expectedDigest) {
  throw new Error("Data export is missing its source checksum.");
}
const liveSourceDigest = readSourceDigest();
if (liveSourceDigest !== expectedDigest) {
  throw new Error("The selected source database changed after its export was created.");
}
const targetDigest = readTargetDigest();
if (targetDigest !== expectedDigest) {
  throw new Error("D1 data checksum does not match the selected source database.");
}

const totalRows = Object.values(counts).reduce((sum, count) => sum + count, 0);
console.log(
  `D1 ${action} ${target} verified: ${totalRows} records across ${names.length} tables; source checksum matches and foreign keys are clean.`,
);

function readCounts(): Record<string, number> {
  const rows = runWrangler([
    "d1",
    "execute",
    "danphehealthdb",
    targetFlag,
    "--command",
    countQuery,
    "--json",
  ]);
  if (rows.length !== 1) {
    throw new Error("Wrangler did not return the expected D1 count row.");
  }

  return Object.fromEntries(names.map((name) => [name, Number(rows[0][name])]));
}

function readSourceDigest() {
  const source = new Database(sourcePath, { readonly: true });
  const tableDigests: Record<string, string> = {};
  try {
    for (const name of names) {
      const columns = source
        .query(`PRAGMA table_info(${quoteIdentifier(name)})`)
        .all() as { name: string; type: string }[];
      const rows = source.query(`SELECT * FROM ${quoteIdentifier(name)}`).all() as Record<
        string,
        unknown
      >[];
      tableDigests[name] = digestTableRows(
        columns.map((column) => column.name),
        rows,
      );
    }
  } finally {
    source.close();
  }
  return digestTables(tableDigests);
}

function readTargetDigest() {
  const source = new Database(sourcePath, { readonly: true });
  const tableDigests: Record<string, string> = {};
  try {
    for (const name of names) {
      const columns = source
        .query(`PRAGMA table_info(${quoteIdentifier(name)})`)
        .all() as { name: string; type: string }[];
      const jsonFields = columns
        .flatMap((column) => [
          `'${column.name.replaceAll("'", "''")}'`,
          column.type.toUpperCase().includes("BLOB")
            ? `hex(${quoteIdentifier(column.name)})`
            : quoteIdentifier(column.name),
        ])
        .join(", ");
      const rows = runWrangler([
        "d1",
        "execute",
        "danphehealthdb",
        targetFlag,
        "--command",
        `SELECT json_object(${jsonFields}) AS payload FROM ${quoteIdentifier(name)}`,
        "--json",
      ]).map((row) => {
        if (typeof row.payload !== "string") {
          throw new Error("Wrangler returned an invalid D1 data-check response.");
        }
        return JSON.parse(row.payload) as Record<string, unknown>;
      });
      tableDigests[name] = digestTableRows(
        columns.map((column) => column.name),
        rows,
      );
    }
  } finally {
    source.close();
  }
  return digestTables(tableDigests);
}

function runWrangler(args: string[]) {
  const processResult = spawnSync(
    process.execPath,
    ["x", "wrangler", ...args],
    { encoding: "utf8", windowsHide: true },
  );
  if (processResult.error || processResult.status !== 0) {
    throw new Error(
      `Wrangler D1 command failed${processResult.status === null ? "" : ` with exit code ${processResult.status}`}.`,
    );
  }

  let result: WranglerResult[];
  try {
    result = JSON.parse(processResult.stdout) as WranglerResult[];
  } catch {
    throw new Error("Wrangler returned an invalid JSON response.");
  }
  if (result.some((queryResult) => !queryResult.success)) {
    throw new Error("Wrangler reported an unsuccessful D1 query.");
  }
  return result.flatMap((queryResult) => queryResult.results);
}

function quoteIdentifier(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}
