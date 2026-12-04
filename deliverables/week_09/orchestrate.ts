// Usage: node orchestrate.ts '<userId>' '<message>'
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { classifyIntent, type Intent } from "./intent.ts";
import {
  emailDraftAgent,
  marketStatsAgent,
  propertySearchAgent,
  ragAgent,
  recommendationAgent,
} from "./agents.ts";

export type OrchestratorResult = {
  userId: string;
  message: string;
  intent: Intent;
  result: unknown;
};

export function formatCombinedResponse(listings: unknown, stats: unknown) {
  const listingData = listings as {
    count?: number;
    cards?: Array<{ address?: string; price?: number; beds?: number; baths?: string | number }>;
  };
  const marketData = stats as {
    city?: string | null;
    medianClosePrice?: number;
    trendChangePct?: number | null;
    monthsOfSupply?: number;
    reply?: string;
  };

  const top = (listingData.cards ?? []).slice(0, 3).map((card) => ({
    address: card.address,
    price: card.price,
    beds: card.beds,
    baths: card.baths,
  }));

  return {
    listings,
    stats,
    summary: {
      city: marketData.city ?? null,
      listingCount: listingData.count ?? 0,
      topListings: top,
      medianClosePrice: marketData.medianClosePrice ?? null,
      trendChangePct: marketData.trendChangePct ?? null,
      monthsOfSupply: marketData.monthsOfSupply ?? null,
      marketNote: marketData.reply ?? null,
    },
  };
}

export async function orchestrate(query: string, userId: string): Promise<OrchestratorResult> {
  const intent = classifyIntent(query);
  let result: unknown;

  switch (intent) {
    case "search":
      result = propertySearchAgent(query);
      break;
    case "market":
      result = marketStatsAgent(query);
      break;
    case "recommend":
      result = recommendationAgent(query);
      break;
    case "knowledge":
      result = ragAgent(query);
      break;
    case "email":
      result = emailDraftAgent(query);
      break;
    case "mixed": {
      const [listings, stats] = await Promise.all([
        Promise.resolve().then(() => propertySearchAgent(query)),
        Promise.resolve().then(() => marketStatsAgent(query)),
      ]);
      result = formatCombinedResponse(listings, stats);
      break;
    }
    default:
      result = {
        response:
          "I'm not sure how to help with that. Try asking about properties, market trends, recommendations, or MLS terms.",
      };
  }

  return { userId, message: query, intent, result };
}

const isMain =
  Boolean(process.argv[1]) &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1]!);

if (isMain) {
  const userId = process.argv[2]?.trim();
  const message = process.argv.slice(3).join(" ").trim();
  if (!userId || !message) {
    console.error("Usage: node orchestrate.ts '<userId>' '<message>'");
    process.exit(1);
  }

  const out = await orchestrate(message, userId);
  console.log(JSON.stringify(out, null, 2));
}
