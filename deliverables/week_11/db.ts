// MySQL pool for Week 11. Every query goes through safeQuery, which applies
// the Part 3 guardrails (SELECT only, LIMIT <= 50, row cap).
import { config } from "dotenv";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { assertSafeQuery, enforceRowLimit } from "./guardrails.ts";

const here = dirname(fileURLToPath(import.meta.url));

const envCandidates = [
  resolve(homedir(), "projects/idx_ai/.env"),
  resolve(here, "../../../.env"),
];

const envPath = envCandidates.find((p) => existsSync(p));
if (envPath) {
  config({ path: envPath });
}

if (!process.env.MYSQL_USER || !process.env.MYSQL_DATABASE) {
  throw new Error(
    `MySQL env not loaded. Tried:\n${envCandidates.map((p) => `  - ${p}`).join("\n")}`,
  );
}

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  ssl: { rejectUnauthorized: false },
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
});

// The only query path for Week 11. Rejects unsafe SQL before it reaches MySQL.
export async function safeQuery<T extends RowDataPacket = RowDataPacket>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  assertSafeQuery(sql);
  const [rows] = await pool.execute<T[] | ResultSetHeader>(sql, params);
  return enforceRowLimit(rows as T[]);
}

export { pool };
