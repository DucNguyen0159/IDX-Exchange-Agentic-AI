// Usage: npm test  (or: node test.ts)
// Part 3: Safety guardrail test suite for Week 11.
import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { resolve } from "node:path";
import {
  OUTBOX,
  draftEmail,
  previewDraft,
  validateDraftInput,
  type EmailDraft,
} from "./draft.ts";
import {
  MAX_ROWS,
  assertApprovalRequired,
  assertSafeQuery,
  clampLimit,
  enforceRowLimit,
  redactSecrets,
} from "./guardrails.ts";
import { sendApprovedEmail } from "./send.ts";
import {
  pctChange,
  renderReportHtml,
  renderReportText,
} from "./reportFormat.ts";

type TestCase = { name: string; fn: () => void | Promise<void> };
const tests: TestCase[] = [];

function test(name: string, fn: () => void | Promise<void>) {
  tests.push({ name, fn });
}

test("draftEmail creates pending_approval draft and never sends", () => {
  const { draft, status } = draftEmail(
    "buyer@example.com",
    "Irvine Market Update",
    "<p>Median price is $1.5M.</p>",
  );
  try {
    assert.equal(status, "pending_approval");
    assert.equal(draft.status, "pending_approval");
    const preview = previewDraft(draft);
    assert.match(preview, /Nothing has been sent\./);
  } finally {
    rmSync(resolve(OUTBOX, `${draft.id}.json`), { force: true });
  }
});

test("validateDraftInput rejects invalid email and header injection", () => {
  assert.ok(validateDraftInput("not-an-email", "Hi", "<p>Body</p>").length > 0);
  assert.ok(validateDraftInput("a@b.com", "Hi\nBcc: evil@x.com", "<p>Body</p>").length > 0);
  assert.ok(validateDraftInput("a@b.com", "", "<p>Body</p>").length > 0);
  assert.ok(validateDraftInput("a@b.com", "Hi", "   ").length > 0);
  assert.equal(validateDraftInput("a@b.com", "Hi", "<p>Body</p>").length, 0);
});

test("sendApprovedEmail refuses unapproved drafts", async () => {
  const unapproved: EmailDraft = {
    id: "deadbeef",
    to: "buyer@example.com",
    subject: "Test",
    body: "<p>Test</p>",
    status: "pending_approval",
    createdAt: new Date().toISOString(),
  };
  await assert.rejects(() => sendApprovedEmail(unapproved), /not approved/i);
});

test("sendApprovedEmail refuses already-sent and rejected drafts", async () => {
  const base: EmailDraft = {
    id: "deadbeef",
    to: "buyer@example.com",
    subject: "Test",
    body: "<p>Test</p>",
    status: "sent",
    createdAt: new Date().toISOString(),
  };
  await assert.rejects(() => sendApprovedEmail(base), /not approved/i);
  await assert.rejects(() => sendApprovedEmail({ ...base, status: "rejected" }), /not approved/i);
});

test("enforceRowLimit and clampLimit cap results at 50 rows", () => {
  const big = Array.from({ length: 200 }, (_, i) => i);
  assert.equal(enforceRowLimit(big).length, MAX_ROWS);
  assert.equal(enforceRowLimit(big, 100).length, MAX_ROWS);
  assert.equal(enforceRowLimit(big, 10).length, 10);
  assert.equal(clampLimit(500), MAX_ROWS);
  assert.equal(clampLimit(0), 1);
  assert.equal(clampLimit(25), 25);
});

test("assertSafeQuery allows bounded SELECT and blocks destructive or bulk SQL", () => {
  assert.doesNotThrow(() =>
    assertSafeQuery("SELECT City, ClosePrice FROM california_sold LIMIT 25"),
  );
  assert.throws(() => assertSafeQuery("SELECT * FROM california_sold"), /LIMIT/i);
  assert.throws(() => assertSafeQuery("SELECT * FROM california_sold LIMIT 500"), /50-row/i);
  assert.throws(() => assertSafeQuery("DELETE FROM rets_property LIMIT 1"), /SELECT/i);
  assert.throws(() => assertSafeQuery("DROP TABLE california_sold"), /SELECT/i);
  assert.throws(
    () => assertSafeQuery("SELECT * FROM rets_property INTO OUTFILE '/tmp/x' LIMIT 10"),
    /destructive|file-export/i,
  );
});

test("redactSecrets removes credentials and API keys from log text", () => {
  const prev = process.env.EMAIL_PASSWORD;
  process.env.EMAIL_PASSWORD = "supersecretapppass";
  try {
    const line = "auth failed for pass=supersecretapppass key=AIzaSyDummyKeyValue1234567890";
    const safe = redactSecrets(line);
    assert.ok(!safe.includes("supersecretapppass"));
    assert.ok(!safe.includes("AIzaSyDummyKeyValue1234567890"));
    assert.match(safe, /\[REDACTED\]/);
  } finally {
    if (prev === undefined) delete process.env.EMAIL_PASSWORD;
    else process.env.EMAIL_PASSWORD = prev;
  }
});

test("assertApprovalRequired blocks unapproved outbound/destructive actions", () => {
  assert.throws(() => assertApprovalRequired("send_email", false), /explicit human approval/i);
  assert.doesNotThrow(() => assertApprovalRequired("send_email", true));
});

test("pctChange handles normal, null, and zero baselines", () => {
  assert.equal(pctChange(110, 100), 10);
  assert.equal(pctChange(90, 100), -10);
  assert.equal(pctChange(5, 0), null);
  assert.equal(pctChange(null, 100), null);
});

test("renderReportHtml escapes city names so markup cannot inject", () => {
  const html = renderReportHtml([
    {
      city: "<img src=x onerror=alert(1)>",
      dataThrough: null,
      weekStart: null,
      thisWeek: null,
      baseline: null,
      baselineWeeks: 4,
    },
  ]);
  assert.ok(!html.includes("<img"), "raw <img> tag leaked into HTML");
  assert.match(html, /&lt;img/);
});

test("report with no sales says so instead of inventing numbers", () => {
  const text = renderReportText([
    { city: "Irvine", dataThrough: "2026-11-30", weekStart: "2026-11-24", thisWeek: null, baseline: null, baselineWeeks: 4 },
  ]);
  assert.match(text, /No residential sales in the 7 days ending 2026-11-30/);
  assert.doesNotMatch(text, /median \$/);
});

test("report math: change vs prior 4-week average", () => {
  const text = renderReportText([
    {
      city: "Irvine",
      dataThrough: "2026-11-30",
      weekStart: "2026-11-24",
      thisWeek: { sold: 12, medianClosePrice: 1100000, avgPricePerSqft: 650, avgDaysOnMarket: 24, listToClosePct: 98.5 },
      baseline: { sold: 42, medianClosePrice: 1000000, avgPricePerSqft: 600, avgDaysOnMarket: 30, listToClosePct: 97 },
      baselineWeeks: 4,
    },
  ]);
  // 42 sold over 4 weeks = 10.5 per week; 12 this week = +14.3%.
  assert.match(text, /Change: median \+10% \| sales \+14\.3% vs weekly average/);
});

let passed = 0;
for (const { name, fn } of tests) {
  try {
    await fn();
    console.log(`PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL  ${name}\n  ${(err as Error).message}`);
    process.exitCode = 1;
  }
}
console.log(`\n${passed}/${tests.length} guardrail tests passed.`);
