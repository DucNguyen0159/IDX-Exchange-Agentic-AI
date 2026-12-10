// Loads ~/projects/idx_ai/.env (falls back to the repo-relative path).
// Only setting NAMES are ever printed. Values are never logged.
import { config } from "dotenv";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

export const envCandidates = [
  resolve(homedir(), "projects/idx_ai/.env"),
  resolve(here, "../../../.env"),
];

const envPath = envCandidates.find((path) => existsSync(path));
if (envPath) {
  config({ path: envPath });
}

// Returns the NAMES of missing email settings. Never returns values.
export function missingEmailSettings(): string[] {
  return ["EMAIL_USER", "EMAIL_PASSWORD"].filter((name) => !process.env[name]);
}
