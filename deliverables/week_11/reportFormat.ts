// Pure formatting for the weekly market report. No database import, so tests
// can run without MySQL. Used by marketReport.ts and the draft email.

export type Stats = {
  sold: number;
  medianClosePrice: number;
  avgPricePerSqft: number;
  avgDaysOnMarket: number;
  listToClosePct: number;
};

export type CityReport = {
  city: string;
  dataThrough: string | null; // latest CloseDate in the data, YYYY-MM-DD
  weekStart: string | null; // first day of the 7-day window, YYYY-MM-DD
  thisWeek: Stats | null;
  baseline: Stats | null; // prior 4 weeks, combined
  baselineWeeks: number;
};

// Percent change from `before` to `now`, rounded to one decimal. Null if unknown.
export function pctChange(
  now: number | null | undefined,
  before: number | null | undefined,
): number | null {
  if (now == null || before == null || before === 0) return null;
  return Math.round(((now - before) / before) * 1000) / 10;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function money(value: number): string {
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

function signed(value: number | null): string {
  if (value == null) return "n/a";
  return `${value > 0 ? "+" : ""}${value}%`;
}

// One block of plain-text lines per city. The HTML version reuses these lines.
export function reportLines(reports: CityReport[]): string[] {
  const lines: string[] = [];
  for (const r of reports) {
    lines.push(`Weekly market report: ${r.city}`);
    if (!r.dataThrough || !r.weekStart) {
      lines.push("No residential sales found in the data for this city.", "");
      continue;
    }
    lines.push(`Week: ${r.weekStart} to ${r.dataThrough} (latest sale in the data)`);
    if (!r.thisWeek) {
      lines.push(`No residential sales in the 7 days ending ${r.dataThrough}.`, "");
      continue;
    }
    const t = r.thisWeek;
    lines.push(
      `This week: ${t.sold} sold | median ${money(t.medianClosePrice)} | ` +
        `${money(t.avgPricePerSqft)}/sqft | ${t.avgDaysOnMarket} days on market | ` +
        `list-to-close ${t.listToClosePct}%`,
    );
    if (r.baseline) {
      const b = r.baseline;
      const weeklyAvg = Math.round((b.sold / r.baselineWeeks) * 10) / 10;
      lines.push(
        `Prior ${r.baselineWeeks} weeks: ${weeklyAvg} sold per week | ` +
          `median ${money(b.medianClosePrice)} | ${b.avgDaysOnMarket} days on market`,
      );
      lines.push(
        `Change: median ${signed(pctChange(t.medianClosePrice, b.medianClosePrice))} | ` +
          `sales ${signed(pctChange(t.sold, weeklyAvg))} vs weekly average`,
      );
    } else {
      lines.push(`Prior ${r.baselineWeeks} weeks: no residential sales to compare.`);
    }
    lines.push("");
  }
  lines.push("Data source: california_sold (residential sold comps). Read-only report.");
  return lines;
}

export function renderReportText(reports: CityReport[]): string {
  return reportLines(reports).join("\n");
}

// Each line becomes one escaped <p>. City names are escaped, so markup in a
// name cannot inject HTML into the email.
export function renderReportHtml(reports: CityReport[]): string {
  return reportLines(reports)
    .filter((line) => line !== "")
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
}

export function reportSubject(reports: CityReport[]): string {
  const cities = reports.map((r) => r.city).join(", ");
  const through = reports.find((r) => r.dataThrough)?.dataThrough ?? "no data";
  return `Weekly market report: ${cities} (data through ${through})`;
}
