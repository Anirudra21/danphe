import { Database } from "bun:sqlite";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const sourcePath = join(root, "db", "custom.db");
const source = new Database(sourcePath, { readonly: true });
const target = new Database(":memory:");
const expectedTables = [
  "AuditLog",
  "Client",
  "ContactMessage",
  "DemoRequest",
  "Download",
  "DownloadVersion",
  "Faq",
  "GlobeMarker",
  "HomeSection",
  "JobOpening",
  "LeadNote",
  "LoginAttempt",
  "MediaAsset",
  "Module",
  "NewsPost",
  "NewsletterSubscriber",
  "PageSection",
  "PageSeo",
  "PasswordResetToken",
  "PricingPlan",
  "RateLimitEvent",
  "SiteSetting",
  "TeamMember",
  "Testimonial",
  "User",
].sort();

try {
  target.exec(readFileSync(join(root, "migrations", "0001_init.sql"), "utf8"));
  target.exec(
    readFileSync(join(root, "migrations", "0002_open_next_tag_cache.sql"), "utf8"),
  );

  const sourceTables = tableNames(source).sort();
  const migrationTables = tableNames(target)
    .filter((name) => name !== "revalidations")
    .sort();
  if (
    JSON.stringify(sourceTables) !== JSON.stringify(expectedTables) ||
    JSON.stringify(migrationTables) !== JSON.stringify(expectedTables)
  ) {
    throw new Error("Source and migration table sets do not match the expected 25 tables.");
  }

  const differences: string[] = [];
  for (const table of expectedTables) {
    compareTable(source, target, table, differences);
  }
  compareTriggers(source, target, expectedTables, differences);
  if (differences.length > 0) {
    throw new Error(`Schema mismatch: ${differences.join("; ")}`);
  }

  console.log("Schema verified: all 25 tables, columns, indexes, and foreign keys match.");
} finally {
  source.close();
  target.close();
}

function tableNames(database: Database) {
  return (database
    .query("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[]).map((row) => row.name);
}

function compareTable(
  sourceDb: Database,
  migrationDb: Database,
  table: string,
  differences: string[],
) {
  const quotedTable = quoteIdentifier(table);
  const sourceColumns = sourceDb
    .query(`PRAGMA table_info(${quotedTable})`)
    .all() as ColumnInfo[];
  const migrationColumns = migrationDb
    .query(`PRAGMA table_info(${quotedTable})`)
    .all() as ColumnInfo[];
  if (JSON.stringify(sourceColumns) !== JSON.stringify(migrationColumns)) {
    differences.push(`${table} columns`);
  }

  const sourceIndexes = indexSignatures(sourceDb, table);
  const migrationIndexes = indexSignatures(migrationDb, table);
  if (JSON.stringify(sourceIndexes) !== JSON.stringify(migrationIndexes)) {
    differences.push(`${table} indexes`);
  }

  const sourceForeignKeys = foreignKeySignatures(sourceDb, table);
  const migrationForeignKeys = foreignKeySignatures(migrationDb, table);
  if (JSON.stringify(sourceForeignKeys) !== JSON.stringify(migrationForeignKeys)) {
    differences.push(`${table} foreign keys`);
  }
}

type ColumnInfo = {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
};

function indexSignatures(database: Database, table: string) {
  const indexes = database
    .query(`PRAGMA index_list(${quoteIdentifier(table)})`)
    .all() as {
    name: string;
    unique: number;
    origin: string;
    partial: number;
  }[];

  return indexes
    .map((index) => {
      const columns = database
        .query(`PRAGMA index_xinfo(${quoteIdentifier(index.name)})`)
        .all() as { name: string | null; key: number }[];
      return {
        name: index.origin === "c" ? index.name : null,
        unique: index.unique,
        origin: index.origin,
        partial: index.partial,
        columns: columns.filter((column) => column.key === 1).map((column) => column.name),
      };
    })
    .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
}

function foreignKeySignatures(database: Database, table: string) {
  return (database
    .query(`PRAGMA foreign_key_list(${quoteIdentifier(table)})`)
    .all() as {
    table: string;
    from: string;
    to: string;
    on_update: string;
    on_delete: string;
    match: string;
  }[])
    .map(({ table: parent, from, to, on_update, on_delete, match }) => ({
      table: parent,
      from,
      to,
      on_update,
      on_delete,
      match,
    }))
    .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
}

function compareTriggers(
  sourceDb: Database,
  migrationDb: Database,
  tables: string[],
  differences: string[],
) {
  const placeholders = tables.map(() => "?").join(", ");
  const readTriggers = (database: Database) =>
    database
      .query(
        `SELECT name, tbl_name, sql FROM sqlite_master WHERE type = 'trigger' AND tbl_name IN (${placeholders}) ORDER BY name`,
      )
      .all(...tables);
  if (
    JSON.stringify(readTriggers(sourceDb)) !==
    JSON.stringify(readTriggers(migrationDb))
  ) {
    differences.push("triggers");
  }
}

function quoteIdentifier(identifier: string) {
  return `"${identifier.replaceAll('"', '""')}"`;
}
