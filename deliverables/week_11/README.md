# Week 11 — Email Agents & Safety Guardrails

Email workflows with a strict **draft-then-approve** human gate, a weekly market report populated from `california_sold`, and an automated safety guardrail test suite.

## Files

| File | Purpose |
|------|---------|
| `draft.ts` | Step 1 of the approval flow: validates recipient, subject (blocks CRLF header injection), and body, then writes `outbox/<id>.json` with `status: "pending_approval"`. Never sends mail. |
| `env.ts` | Loads `~/projects/idx_ai/.env` (with repo-relative fallback) and reports missing setting **names** only — never values. |
| `send.ts` | Step 2 of the approval flow: `--verify` checks Gmail login without sending; `<id>` previews the draft; `<id> --send` is the only path that sends via Nodemailer (Gmail App Password) and marks the draft `sent`. |
| `guardrails.ts` | Enforces the handbook's non-negotiable safety rules: `MAX_ROWS = 50` cap (`clampLimit`, `enforceRowLimit`), secret redaction (`redactSecrets`), read-only bounded SQL check (`assertSafeQuery`), and explicit approval gate (`assertApprovalRequired`). |
| `db.ts` | MySQL pool with TLS enabled and `safeQuery`, which runs `assertSafeQuery` and `enforceRowLimit` on every query. |
| `reportFormat.ts` | Pure text and HTML-escaped formatter for the weekly market report (no DB import, so unit tests run offline). |
| `marketReport.ts` | Queries `california_sold` for each city's latest 7-day window vs. the prior 4-week weekly average, and optionally saves a draft email. |
| `test.ts` | 12-test safety guardrail and report formatting suite (`npm test`). Sends no real emails. |
| `SKILL.md` | OpenClaw `email-assistant` skill definition for the `coordinator` agent. |

## Commands

Run from `deliverables/week_11/`:

```bash
# 1. Run the safety guardrail test suite (12/12 passing, no emails sent)
npm test

# 2. Verify Gmail App Password login without sending anything
node send.ts --verify

# 3. Draft an email (saved to outbox/<id>.json as pending_approval; never sends)
node draft.ts 'recipient@example.com' 'Week 11 send test' '<p>Hello from the approval flow.</p>'

# 4. Preview a saved draft, then send only with explicit --send approval
node send.ts <id>
node send.ts <id> --send

# 5. Generate a weekly market report from california_sold (add an email to also save a draft)
node marketReport.ts Irvine,Pasadena
node marketReport.ts Irvine,Pasadena recipient@example.com

# 6. Install the OpenClaw skill into the coordinator workspace
npm run install-skill
```

## Safety Rules Enforced

1. **No autonomous sending:** `draftEmail` always returns `status: "pending_approval"`; `sendApprovedEmail` throws unless the draft is explicitly approved and not already sent.
2. **No secret leakage:** credentials stay in `.env`, `env.ts` only reports variable names, and `redactSecrets` strips secret values/API keys from logs.
3. **No bulk MLS export:** `assertSafeQuery` blocks non-`SELECT`, destructive, or file-export SQL and requires `LIMIT <= 50`; `enforceRowLimit` caps returned arrays at 50 rows.
4. **No unapproved outbound/destructive actions:** `assertApprovalRequired` blocks any action without explicit confirmation.

## Live Verification

- **Safety guardrail suite (`npm test`):** `12/12 guardrail tests passed.`
- **Weekly market report (`node marketReport.ts Irvine,Pasadena`):**
  - Irvine (`2026-09-11` to `2026-09-17`): 46 sold, median `$1,525,000`, `$757/sqft`, 49 DOM, 97.4% list-to-close (`+0.8%` median, `+8.2%` sales vs. prior 4-week average).
  - Pasadena (`2026-09-11` to `2026-09-17`): 9 sold, median `$1,055,000`, `$804/sqft`, 44 DOM, 102.5% list-to-close (`-18.8%` median, `-57.7%` sales vs. prior 4-week average).
- **Approved Gmail delivery (`node send.ts b502a5a8 --send`):**

![Approved Gmail send proof](gmail_approved_send.png)
