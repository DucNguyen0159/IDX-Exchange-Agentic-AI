// Usage: node intent.ts '<message>'
// Part 1: classify a user message into one orchestrator intent.
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export type Intent =
  | "search"
  | "market"
  | "recommend"
  | "knowledge"
  | "mixed"
  | "email"
  | "unknown";

const SEARCH_RE =
  /\b(find|show|search|list|looking for|homes?|listings?|condo|townhome|townhouse|single family|under\s*\$?\d|bed(?:room)?s?|bath(?:room)?s?)\b/i;
const MARKET_RE =
  /\b(market|prices?\s+(?:are\s+)?(?:rising|falling)|trend|days on market|\bdom\b|good time to buy|months of supply|inventory|median|price per|ppsf|list-?to-?close)\b/i;
const RECOMMEND_RE =
  /\b(recommend|similar|like (?:this|listing|home)|comps? for|based on listing|listing\s+\d{6,})\b/i;
const KNOWLEDGE_RE =
  /\b(what (?:does|is|are)|mean\??|definition|columns?|field(?:s)?|glossary|terminology|explain)\b/i;
const EMAIL_RE = /\b(email|draft (?:an? )?email|send (?:me )?(?:a )?summary|mail)\b/i;

export function classifyIntent(query: string): Intent {
  const text = query.trim();
  if (!text) return "unknown";

  const search = SEARCH_RE.test(text);
  const market = MARKET_RE.test(text);
  const recommend = RECOMMEND_RE.test(text);
  const knowledge = KNOWLEDGE_RE.test(text);
  const email = EMAIL_RE.test(text);

  // Mixed search + market is the handbook example.
  if (search && market) return "mixed";

  // Prefer the more specific intents when several match.
  if (recommend) return "recommend";
  if (email) return "email";
  if (knowledge && !search) return "knowledge";
  if (market) return "market";
  if (search) return "search";
  if (knowledge) return "knowledge";
  return "unknown";
}

const isMain =
  Boolean(process.argv[1]) &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1]!);

if (isMain) {
  const message = process.argv.slice(2).join(" ").trim();
  if (!message) {
    console.error("Usage: node intent.ts '<message>'");
    process.exit(1);
  }
  console.log({ message, intent: classifyIntent(message) });
}
