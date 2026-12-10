// Part 3: Safety guardrails from the Week 11 handbook.
// 1. Cap every query result set at 50 rows (no bulk MLS export).
// 2. Redact secrets before anything is logged.
// 3. Block destructive or bulk-export SQL.
// 4. Require explicit approval for outbound or destructive actions.

export const MAX_ROWS = 50;

const SECRET_ENV_NAMES = [
  "EMAIL_PASSWORD",
  "GEMINI_API_KEY",
  "MYSQL_PASSWORD",
] as const;

const DESTRUCTIVE_SQL_RE =
  /\b(DROP|DELETE|UPDATE|INSERT|ALTER|TRUNCATE|CREATE|GRANT|REVOKE|INTO\s+OUTFILE|DUMPFILE|LOAD_FILE)\b/i;

// Clamps a SQL LIMIT value to 1..MAX_ROWS.
export function clampLimit(requested?: number, max = MAX_ROWS): number {
  const cap = Math.min(Math.max(1, Math.floor(max)), MAX_ROWS);
  if (requested == null || !Number.isFinite(requested)) return cap;
  return Math.min(Math.max(1, Math.floor(requested)), cap);
}

// Caps an already-fetched array at MAX_ROWS so no caller can dump >50 rows.
export function enforceRowLimit<T>(rows: T[], max = MAX_ROWS): T[] {
  return rows.slice(0, clampLimit(max));
}

// Replaces any loaded secret values (and common API key prefixes) with [REDACTED].
export function redactSecrets(text: string): string {
  let safe = text;
  for (const name of SECRET_ENV_NAMES) {
    const val = process.env[name];
    if (val && val.length >= 4) {
      safe = safe.split(val).join("[REDACTED]");
    }
  }
  // Catch Google/Gemini API keys even if not in process.env.
  safe = safe.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED]");
  return safe;
}

// Rejects non-SELECT, destructive, file-export, or unbounded (>50 rows) SQL.
export function assertSafeQuery(sql: string): void {
  const trimmed = sql.trim();
  if (!/^SELECT\b/i.test(trimmed)) {
    throw new Error("Blocked: only SELECT queries are allowed.");
  }
  if (DESTRUCTIVE_SQL_RE.test(trimmed)) {
    throw new Error("Blocked: destructive or file-export SQL is not allowed.");
  }
  const limitMatch = trimmed.match(/\bLIMIT\s+(\d+)\b/i);
  if (!limitMatch) {
    throw new Error(`Blocked: query must include a LIMIT (<= ${MAX_ROWS}).`);
  }
  const limit = Number(limitMatch[1]);
  if (limit > MAX_ROWS) {
    throw new Error(`Blocked: LIMIT ${limit} exceeds the ${MAX_ROWS}-row safety cap.`);
  }
}

// Gate for any outbound or destructive action.
export function assertApprovalRequired(action: string, approved: boolean): void {
  if (!approved) {
    throw new Error(`Blocked: "${action}" requires explicit human approval.`);
  }
}
