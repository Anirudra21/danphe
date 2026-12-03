import { getCloudflareContext } from "@opennextjs/cloudflare";

type D1Value = string | number | null | ArrayBuffer | ArrayBufferView;

export interface D1BatchStatement {
  sql: string;
  params: D1Value[];
}

export async function runD1Batch(statements: D1BatchStatement[]) {
  if (statements.length === 0) return [];

  const database = getCloudflareContext().env.DB;
  if (!database) throw new Error('Cloudflare D1 binding "DB" is not configured');

  return database.batch(
    statements.map(({ sql, params }) => database.prepare(sql).bind(...params)),
  );
}
