// Usage: node draft.ts 'buyer@example.com' 'Subject line' '<p>Email body</p>'
// Part 1: draft-then-approve, step 1. Validates the email and saves it to
// outbox/<id>.json with status "pending_approval". This file never sends mail.
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type DraftStatus = "pending_approval" | "approved" | "sent" | "rejected";

export type EmailDraft = {
  id: string;
  to: string;
  subject: string;
  body: string;
  status: DraftStatus;
  createdAt: string;
  sentAt?: string;
  messageId?: string;
};

const here = dirname(fileURLToPath(import.meta.url));
export const OUTBOX = resolve(here, "outbox");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_RE = /^[a-f0-9]{8}$/;
export const MAX_SUBJECT_CHARS = 150;
export const MAX_BODY_CHARS = 20000;

// Returns a list of problems. An empty list means the input is safe to draft.
export function validateDraftInput(to: string, subject: string, body: string): string[] {
  const problems: string[] = [];
  if (!EMAIL_RE.test(to.trim())) problems.push("recipient is not a valid email address");
  if (!subject.trim()) problems.push("subject is empty");
  if (/[\r\n]/.test(subject)) problems.push("subject must be one line (no line breaks)");
  if (subject.length > MAX_SUBJECT_CHARS) {
    problems.push(`subject is longer than ${MAX_SUBJECT_CHARS} characters`);
  }
  if (!body.trim()) problems.push("body is empty");
  if (body.length > MAX_BODY_CHARS) {
    problems.push(`body is longer than ${MAX_BODY_CHARS} characters`);
  }
  return problems;
}

// STEP 1 of the handbook flow. Never sends. Writes the draft to the outbox.
export function draftEmail(
  to: string,
  subject: string,
  body: string,
): { draft: EmailDraft; status: "pending_approval" } {
  const problems = validateDraftInput(to, subject, body);
  if (problems.length) {
    throw new Error(`Draft rejected: ${problems.join("; ")}`);
  }

  const draft: EmailDraft = {
    id: randomUUID().slice(0, 8),
    to: to.trim(),
    subject: subject.trim(),
    body,
    status: "pending_approval",
    createdAt: new Date().toISOString(),
  };

  mkdirSync(OUTBOX, { recursive: true });
  writeFileSync(resolve(OUTBOX, `${draft.id}.json`), JSON.stringify(draft, null, 2));
  return { draft, status: "pending_approval" };
}

export function loadDraft(id: string): EmailDraft {
  if (!ID_RE.test(id)) throw new Error(`Invalid draft id: ${id}`);
  const path = resolve(OUTBOX, `${id}.json`);
  if (!existsSync(path)) throw new Error(`No draft with id ${id}`);
  return JSON.parse(readFileSync(path, "utf8")) as EmailDraft;
}

// Overwrites outbox/<id>.json. Used by send.ts to record "sent".
export function saveDraft(draft: EmailDraft): void {
  if (!ID_RE.test(draft.id)) throw new Error(`Invalid draft id: ${draft.id}`);
  mkdirSync(OUTBOX, { recursive: true });
  writeFileSync(resolve(OUTBOX, `${draft.id}.json`), JSON.stringify(draft, null, 2));
}

// Plain-text preview so Henry can read exactly what would be sent.
export function previewDraft(draft: EmailDraft): string {
  const text = draft.body
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .trim();
  return [
    `DRAFT ${draft.id}  status: ${draft.status}`,
    `To:      ${draft.to}`,
    `Subject: ${draft.subject}`,
    "---",
    text,
    "---",
    "Nothing has been sent.",
  ].join("\n");
}

// CLI entry point, only when run directly (not when imported).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [to = "", subject = "", body = ""] = process.argv.slice(2);
  const { draft } = draftEmail(to, subject, body);
  console.log(previewDraft(draft));
}
