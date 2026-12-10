---
name: email-assistant
description: Draft emails and weekly market reports with a strict human-approval gate. Never sends without explicit confirmation.
---

# Email Assistant (Draft-Then-Approve)

Use this skill when the user asks to draft an email, prepare a weekly market report email, or send an approved draft.

## Commands (run inside this skill directory)

1. **Draft an email (never sends):**
   ```bash
   node draft.ts '<to>' '<subject>' '<htmlBody>'
   ```
   Saves `outbox/<id>.json` with `status: "pending_approval"` and prints a preview.

2. **Generate a weekly market report from `california_sold` (and optionally draft it):**
   ```bash
   node marketReport.ts 'Irvine,Pasadena'
   node marketReport.ts 'Irvine,Pasadena' '<recipient@email>'
   ```

3. **Preview a saved draft (never sends):**
   ```bash
   node send.ts <id>
   ```

4. **Send ONLY after explicit human confirmation for that exact draft id:**
   ```bash
   node send.ts <id> --send
   ```

## Non-Negotiable Safety Rules

- **Never** run `send.ts <id> --send` unless the user has seen the preview and explicitly confirmed sending that exact draft id.
- **Never** print or log `EMAIL_PASSWORD`, `MYSQL_PASSWORD`, `GEMINI_API_KEY`, or `.env` contents.
- All database queries go through `safeQuery` (read-only `SELECT`, `LIMIT <= 50`).
