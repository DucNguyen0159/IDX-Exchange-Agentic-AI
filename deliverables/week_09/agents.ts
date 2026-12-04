import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const deliverablesCandidates = [
  resolve(homedir(), "projects/idx_ai/IDX-Exchange-Agentic-AI/deliverables"),
  resolve(here, ".."),
];
const deliverables =
  deliverablesCandidates.find((path) => existsSync(resolve(path, "week_03"))) ??
  deliverablesCandidates[0]!;

function parseJsonOutput(raw: string): unknown {
  const startObj = raw.indexOf("{");
  const startArr = raw.indexOf("[");
  let start = -1;
  if (startObj >= 0 && startArr >= 0) start = Math.min(startObj, startArr);
  else start = Math.max(startObj, startArr);
  if (start < 0) {
    throw new Error(`Agent output had no JSON:\n${raw.slice(0, 400)}`);
  }
  return JSON.parse(raw.slice(start));
}

function runWeek(week: string, script: string, args: string[]): unknown {
  const cwd = resolve(deliverables, week);
  const raw = execFileSync(process.execPath, [script, ...args], {
    cwd,
    encoding: "utf8",
    env: process.env,
    maxBuffer: 20 * 1024 * 1024,
  });
  return parseJsonOutput(raw);
}

export function propertySearchAgent(query: string): unknown {
  return runWeek("week_03", "searchFromQuery.ts", [query]);
}

export function marketStatsAgent(query: string): unknown {
  return runWeek("week_05", "market.ts", [query]);
}

export function ragAgent(query: string): unknown {
  return runWeek("week_08", "rag.ts", [query]);
}

export function extractListingId(query: string): string | null {
  const match = query.match(/\b(\d{9,})\b/);
  return match?.[1] ?? null;
}

export function recommendationAgent(query: string): unknown {
  const listingId = extractListingId(query);
  if (!listingId) {
    return {
      error: "Need a listing id in the message, for example: I like listing 1136991548.",
    };
  }
  return runWeek("week_07", "recommend.ts", [listingId]);
}

export function emailDraftAgent(query: string): unknown {
  return {
    status: "pending_approval",
    note: "Email drafting is Week 11. No email was sent.",
    draft: {
      subject: "IDX summary (stub)",
      body: query,
    },
  };
}
