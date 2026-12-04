// Usage: node format.ts
// Part 1: turn orchestrator JSON into WhatsApp-friendly text.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type OrchestratorLike = {
  intent?: string;
  result?: unknown;
};

function money(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(Number(value))) return "n/a";
  return `$${Number(value).toLocaleString("en-US")}`;
}

function listingLines(
  cards: Array<Record<string, unknown>>,
  limit = 5,
): string {
  return cards
    .slice(0, limit)
    .map((card, index) => {
      const address = String(card.address ?? "Unknown address");
      const city = card.city ? `, ${card.city}` : "";
      const price = money(card.price as number | undefined);
      const beds = card.beds ?? "?";
      const baths = card.baths ?? "?";
      const sqft = card.sqft != null ? `${card.sqft} sqft` : "";
      const dom =
        card.DaysOnMarket != null || card.daysOnMarket != null
          ? `${card.DaysOnMarket ?? card.daysOnMarket} days on market`
          : "";
      const extras = [sqft, dom].filter(Boolean).join(" | ");
      return [
        `${index + 1}. *${address}${city}*`,
        `   ${price} | ${beds}bd/${baths}ba${extras ? ` | ${extras}` : ""}`,
      ].join("\n");
    })
    .join("\n\n");
}

export function formatForWhatsApp(payload: OrchestratorLike): string {
  const intent = payload.intent ?? "unknown";
  const result = payload.result;

  if (result == null) return "No results found.";

  if (typeof result === "object" && result !== null && "response" in result) {
    return String((result as { response?: unknown }).response ?? "No results found.");
  }

  if (intent === "knowledge") {
    const data = result as { answer?: string; sources?: Array<{ source?: string }> };
    const sources = (data.sources ?? [])
      .slice(0, 2)
      .map((item) => item.source)
      .filter(Boolean)
      .join(", ");
    return [
      data.answer?.trim() || "I do not know from the indexed documents.",
      sources ? `Source: ${sources}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (intent === "market") {
    const data = result as {
      city?: string | null;
      reply?: string;
      medianClosePrice?: number;
      avgDaysOnMarket?: number;
      listToClosePct?: number;
      monthsOfSupply?: number;
      trendChangePct?: number | null;
      activeCount?: number;
      soldCount?: number;
    };
    if (data.reply) return data.reply;
    const city = data.city ?? "that city";
    const trend =
      data.trendChangePct == null
        ? "trend n/a"
        : `${data.trendChangePct > 0 ? "+" : ""}${data.trendChangePct}% over the recent trend window`;
    return [
      `*${city} market*`,
      `Median close: ${money(data.medianClosePrice)}`,
      `Days on market: ${data.avgDaysOnMarket ?? "n/a"}`,
      `List-to-close: ${data.listToClosePct ?? "n/a"}%`,
      `Active ${data.activeCount ?? "n/a"} | Sold (12mo) ${data.soldCount ?? "n/a"} | Supply ${data.monthsOfSupply ?? "n/a"} months`,
      `Trend: ${trend}`,
    ].join("\n");
  }

  if (intent === "search") {
    const data = result as { count?: number; cards?: Array<Record<string, unknown>> };
    const cards = data.cards ?? [];
    if (!cards.length) return "No matching active listings found.";
    return [`Found ${data.count ?? cards.length} homes:`, "", listingLines(cards, 5)].join("\n");
  }

  if (intent === "recommend") {
    const data = result as {
      error?: string;
      target?: { address?: string; city?: string; price?: number };
      recommendations?: Array<Record<string, unknown> & { comps?: { deltaPct?: number | null; compPrice?: number } }>;
    };
    if (data.error) return data.error;
    const target = data.target
      ? `Liked: *${data.target.address ?? "listing"}*${data.target.city ? `, ${data.target.city}` : ""} (${money(data.target.price)})`
      : "Recommendations:";
    const rows = (data.recommendations ?? []).slice(0, 5).map((item, index) => {
      const comps =
        item.comps?.deltaPct == null
          ? ""
          : ` | comps ${item.comps.deltaPct > 0 ? "+" : ""}${item.comps.deltaPct}%`;
      return [
        `${index + 1}. *${item.address ?? "listing"}*${item.city ? `, ${item.city}` : ""}`,
        `   ${money(item.price as number | undefined)} | ${item.beds ?? "?"}bd/${item.baths ?? "?"}ba | score ${item.total ?? "n/a"}${comps}`,
      ].join("\n");
    });
    return [target, "", ...rows].join("\n");
  }

  if (intent === "mixed") {
    const data = result as {
      summary?: {
        city?: string | null;
        listingCount?: number;
        topListings?: Array<Record<string, unknown>>;
        medianClosePrice?: number | null;
        trendChangePct?: number | null;
        monthsOfSupply?: number | null;
      };
      listings?: { cards?: Array<Record<string, unknown>>; count?: number };
    };
    const summary = data.summary ?? {};
    const city = summary.city ?? "that city";
    const trend =
      summary.trendChangePct == null
        ? "trend n/a"
        : `${summary.trendChangePct > 0 ? "rising" : summary.trendChangePct < 0 ? "falling" : "flat"} (${summary.trendChangePct > 0 ? "+" : ""}${summary.trendChangePct}%)`;
    const cards = data.listings?.cards ?? summary.topListings ?? [];
    return [
      `*${city}* — prices look ${trend}.`,
      `Median close ${money(summary.medianClosePrice)} | Supply ${summary.monthsOfSupply ?? "n/a"} months.`,
      "",
      `Homes (${summary.listingCount ?? cards.length}):`,
      listingLines(cards as Array<Record<string, unknown>>, 5),
    ].join("\n");
  }

  if (intent === "email") {
    const data = result as { status?: string; note?: string };
    return data.note ?? `Email draft status: ${data.status ?? "pending_approval"}. Nothing was sent.`;
  }

  return "No results found.";
}

const isMain =
  Boolean(process.argv[1]) &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1]!);

if (isMain) {
  const here = dirname(fileURLToPath(import.meta.url));
  const samplePath = resolve(here, "sample-mixed.json");
  const sample = JSON.parse(readFileSync(samplePath, "utf8")) as OrchestratorLike;
  console.log(formatForWhatsApp(sample));
}
