// Usage: node test.ts
// Intent + mixed-routing checks for the Week 9 orchestrator.
import { classifyIntent } from "./intent.ts";
import { formatCombinedResponse, orchestrate } from "./orchestrate.ts";

type Check = { name: string; ok: boolean; detail?: string };

const checks: Check[] = [];

function check(name: string, ok: boolean, detail?: string): void {
  checks.push({ name, ok, detail });
}

const intentCases: Array<[string, string]> = [
  [
    "Find me affordable homes in Pasadena and tell me whether prices are rising.",
    "mixed",
  ],
  ["What does DOM mean?", "knowledge"],
  ["Is now a good time to buy in Irvine?", "market"],
  ["I like listing 1136991548. Recommend similar homes.", "recommend"],
  ["Show me 3 bed condos in Irvine under 1.5M", "search"],
  ["Draft an email summary of Irvine market stats", "email"],
];

for (const [message, expected] of intentCases) {
  const got = classifyIntent(message);
  check(`intent: ${expected}`, got === expected, `got ${got}`);
}

const combined = formatCombinedResponse(
  {
    count: 2,
    cards: [
      { address: "1 Test St", price: 100, beds: 2, baths: "1.0" },
      { address: "2 Test St", price: 200, beds: 3, baths: "2.0" },
    ],
  },
  {
    city: "Pasadena",
    medianClosePrice: 1292385,
    trendChangePct: 17.7,
    monthsOfSupply: 6.7,
  },
);
check("formatCombinedResponse city", combined.summary.city === "Pasadena");
check("formatCombinedResponse listingCount", combined.summary.listingCount === 2);
check("formatCombinedResponse trend", combined.summary.trendChangePct === 17.7);

const mixed = await orchestrate(
  "Find me affordable homes in Pasadena and tell me whether prices are rising.",
  "test-user",
);
const summary = (mixed.result as { summary?: { city?: string; listingCount?: number; trendChangePct?: number } })
  .summary;
check("mixed intent", mixed.intent === "mixed");
check("mixed has Pasadena summary", summary?.city === "Pasadena");
check(
  "mixed has listings and market",
  Boolean(summary && summary.listingCount && summary.listingCount > 0 && summary.trendChangePct != null),
  JSON.stringify(summary),
);

const failed = checks.filter((item) => !item.ok);
for (const item of checks) {
  console.log(`${item.ok ? "PASS" : "FAIL"} ${item.name}${item.detail ? ` (${item.detail})` : ""}`);
}
console.log({ passed: checks.length - failed.length, failed: failed.length, total: checks.length });
if (failed.length) process.exit(1);
