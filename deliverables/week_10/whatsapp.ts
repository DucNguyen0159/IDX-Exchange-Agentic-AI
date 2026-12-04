// Usage: node whatsapp.ts '<userId>' '<message>'
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { formatForWhatsApp, type OrchestratorLike } from "./format.ts";

const here = dirname(fileURLToPath(import.meta.url));

const week09Candidates = [
  resolve(homedir(), "projects/idx_ai/IDX-Exchange-Agentic-AI/deliverables/week_09"),
  resolve(here, "../week_09"),
];

function week09Dir(): string {
  const found = week09Candidates.find((path) => existsSync(resolve(path, "orchestrate.ts")));
  if (!found) {
    throw new Error(
      `week_09 orchestrate.ts not found. Tried:\n${week09Candidates.map((path) => `  - ${path}`).join("\n")}`,
    );
  }
  return found;
}

function parseOrchestratorOutput(raw: string): OrchestratorLike {
  const start = raw.indexOf("{");
  if (start < 0) throw new Error(`Orchestrator output had no JSON:\n${raw.slice(0, 400)}`);
  return JSON.parse(raw.slice(start)) as OrchestratorLike;
}

export async function onWhatsAppMessage(message: string, userId: string): Promise<string> {
  // OpenClaw/WhatsApp already show a typing state while the skill runs.
  // This handler focuses on orchestrate → format.
  try {
    const cwd = week09Dir();
    const raw = execFileSync(process.execPath, ["orchestrate.ts", userId, message], {
      cwd,
      encoding: "utf8",
      env: process.env,
      maxBuffer: 20 * 1024 * 1024,
    });
    const payload = parseOrchestratorOutput(raw);
    return formatForWhatsApp(payload);
  } catch (error) {
    console.error("Orchestration error:", error);
    return "Sorry, I hit an issue. Please try again.";
  }
}

const isMain =
  Boolean(process.argv[1]) &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1]!);

if (isMain) {
  const userId = process.argv[2]?.trim();
  const message = process.argv.slice(3).join(" ").trim();
  if (!userId || !message) {
    console.error("Usage: node whatsapp.ts '<userId>' '<message>'");
    process.exit(1);
  }

  const reply = await onWhatsAppMessage(message, userId);
  console.log(reply);
}
