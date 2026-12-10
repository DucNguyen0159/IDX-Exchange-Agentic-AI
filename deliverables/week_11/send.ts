// Usage:
//   node send.ts --verify          check the Gmail login. Sends nothing.
//   node send.ts <id>              show the draft preview. Sends nothing.
//   node send.ts <id> --send       send that exact draft (explicit approval).
// Part 2: draft-then-approve, step 2. Only "--send" calls Gmail.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nodemailer from "nodemailer";
import { loadDraft, previewDraft, saveDraft, type EmailDraft } from "./draft.ts";
import { missingEmailSettings } from "./env.ts";

function createTransporter() {
  const missing = missingEmailSettings();
  if (missing.length) {
    throw new Error(`Missing in .env: ${missing.join(", ")}`);
  }
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      // Gmail shows App Passwords with spaces. Remove them before login.
      pass: process.env.EMAIL_PASSWORD!.replace(/\s/g, ""),
    },
  });
}

// Checks the Gmail login without sending any mail.
export async function verifyEmailConnection(): Promise<void> {
  await createTransporter().verify();
}

// STEP 2 of the handbook flow. Refuses anything that is not approved.
export async function sendApprovedEmail(
  draft: EmailDraft,
): Promise<{ messageId: string }> {
  if (draft.status !== "approved") {
    throw new Error(`Draft ${draft.id} is not approved (status: ${draft.status}). Nothing sent.`);
  }
  const info = await createTransporter().sendMail({
    from: process.env.EMAIL_USER,
    to: draft.to,
    subject: draft.subject,
    html: draft.body,
  });
  return { messageId: info.messageId };
}

async function main(): Promise<void> {
  const [first, second] = process.argv.slice(2);

  if (first === "--verify") {
    await verifyEmailConnection();
    console.log("Gmail login OK. Nothing was sent.");
    return;
  }

  if (!first) {
    console.log("Usage: node send.ts --verify | node send.ts <id> | node send.ts <id> --send");
    process.exitCode = 1;
    return;
  }

  const draft = loadDraft(first);

  if (second !== "--send") {
    console.log(previewDraft(draft));
    console.log(`To send this exact draft, run: node send.ts ${draft.id} --send`);
    return;
  }

  if (draft.status === "sent") {
    throw new Error(`Draft ${draft.id} was already sent. Nothing sent again.`);
  }

  // The --send flag is the explicit human approval for this one draft.
  const { messageId } = await sendApprovedEmail({ ...draft, status: "approved" });
  saveDraft({
    ...draft,
    status: "sent",
    sentAt: new Date().toISOString(),
    messageId,
  });
  console.log(`SENT ${draft.id} to ${draft.to}`);
}

// Run only when executed directly, not when imported.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (err) {
    // Print the message only. Never print config or credentials.
    console.error(`Error: ${(err as Error).message}`);
    process.exitCode = 1;
  }
}
