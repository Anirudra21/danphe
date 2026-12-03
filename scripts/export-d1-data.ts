import { Database } from "bun:sqlite";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  digestTableRows,
  digestTables,
  expectedRowCounts,
} from "./d1-migration-data";

const sourcePath = join(import.meta.dir, "..", "db", "custom.db");
const outputPath = join(import.meta.dir, "..", "db", "d1-data-import.sql");
const source = new Database(sourcePath, { readonly: true });

try {
  const integrity = source.query("PRAGMA integrity_check").get() as {
    integrity_check: string;
  };
  if (integrity.integrity_check !== "ok") {
    throw new Error(`SQLite integrity check failed: ${integrity.integrity_check}`);
  }

  const foreignKeyViolations = source.query("PRAGMA foreign_key_check").all();
  if (foreignKeyViolations.length > 0) {
    throw new Error(
      `Source database has ${foreignKeyViolations.length} foreign-key violation(s)`,
    );
  }

  const tableNames = source
    .query(
      "SELECT name FROM sqlite_master WHERE type = ? AND name NOT LIKE ? ORDER BY name",
    )
    .all("table", "sqlite_%")
    .map((row) => (row as { name: string }).name);

  if (tableNames.length !== 25) {
    throw new Error(`Expected 25 source tables, found ${tableNames.length}`);
  }

  const dependencies = new Map(tableNames.map((name) => [name, new Set<string>()]));
  for (const tableName of tableNames) {
    const quoted = quoteIdentifier(tableName);
    const references = source
      .query(`PRAGMA foreign_key_list(${quoted})`)
      .all() as { table: string }[];
    for (const reference of references) {
      dependencies.get(tableName)?.add(reference.table);
    }
  }

  const insertionOrder = topologicalOrder(tableNames, dependencies);
  const statements: string[] = [];
  let totalRows = 0;
  const actualRowCounts: Record<string, number> = {};
  const tableDigests: Record<string, string> = {};

  for (const tableName of insertionOrder) {
    const quotedTable = quoteIdentifier(tableName);
    const columns = source
      .query(`PRAGMA table_info(${quotedTable})`)
      .all()
      .map((column) => (column as { name: string }).name);
    const rows = source.query(`SELECT * FROM ${quotedTable}`).all() as Record<
      string,
      unknown
    >[];
    actualRowCounts[tableName] = rows.length;
    tableDigests[tableName] = digestTableRows(columns, rows);

    for (const row of rows) {
      const values = columns.map((column) => sqlLiteral(row[column]));
      const statement =
        `INSERT INTO ${quotedTable} (${columns.map(quoteIdentifier).join(", ")}) VALUES (${values.join(", ")});`;
      if (Buffer.byteLength(statement, "utf8") > 90_000) {
        throw new Error("A source row exceeds the safe D1 statement size limit");
      }
      statements.push(statement);
    }
    totalRows += rows.length;
  }

  const sortedActualRowCounts = Object.fromEntries(
    Object.keys(actualRowCounts)
      .sort()
      .map((name) => [name, actualRowCounts[name]]),
  );
  const sortedExpectedRowCounts = Object.fromEntries(
    Object.keys(expectedRowCounts)
      .sort()
      .map((name) => [name, expectedRowCounts[name as keyof typeof expectedRowCounts]]),
  );
  if (JSON.stringify(sortedActualRowCounts) !== JSON.stringify(sortedExpectedRowCounts)) {
    throw new Error("Source table counts differ from the inspected migration snapshot");
  }

  if (totalRows !== 372) {
    throw new Error(`Expected 372 source records, found ${totalRows}`);
  }

  const sourceDigest = digestTables(tableDigests);
  writeFileSync(
    outputPath,
    `-- source-data-sha256: ${sourceDigest}\n${statements.join("\n")}\n`,
    {
      flag: "wx",
      mode: 0o600,
    },
  );
  console.log(`Exported ${totalRows} records from ${tableNames.length} tables.`);
  console.log("The data-only SQL file is local and git-ignored.");
} finally {
  source.close();
}

function quoteIdentifier(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function sqlLiteral(value: unknown): string {
  if (value === null) return "NULL";
  if (typeof value === "string") return `'${value.replaceAll("'", "''")}'`;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Non-finite SQLite number found");
    return String(value);
  }
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Uint8Array) {
    return `X'${Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("")}'`;
  }
  throw new Error(`Unsupported SQLite value type: ${typeof value}`);
}

function topologicalOrder(
  names: string[],
  dependencies: Map<string, Set<string>>,
) {
  const remaining = new Map(
    names.map((name) => [name, new Set(dependencies.get(name) ?? [])]),
  );
  const ordered: string[] = [];

  while (remaining.size > 0) {
    const ready = [...remaining]
      .filter(([, parents]) => parents.size === 0)
      .map(([name]) => name)
      .sort();
    if (ready.length === 0) {
      throw new Error("Source schema has cyclic foreign-key dependencies");
    }

    for (const name of ready) {
      ordered.push(name);
      remaining.delete(name);
    }
    for (const parents of remaining.values()) {
      for (const name of ready) parents.delete(name);
    }
  }

  return ordered;
}
