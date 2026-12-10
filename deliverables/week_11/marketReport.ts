// Usage:
//   node marketReport.ts Irvine,Pasadena                print the weekly report
//   node marketReport.ts Irvine,Pasadena you@mail.com   also save a DRAFT (never sent)
// Part 4: weekly market report from california_sold. Read-only queries.
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import type { RowDataPacket } from "mysql2";
import { pool, safeQuery } from "./db.ts";
import { draftEmail, previewDraft } from "./draft.ts";
import { enforceRowLimit } from "./guardrails.ts";
import {
  pctChange,
  renderReportHtml,
  renderReportText,
  reportSubject,
  type CityReport,
  type Stats,
} from "./reportFormat.ts";

const WEEK_DAYS = 7;
const BASELINE_WEEKS = 4;
const BASE_WHERE = `City = ? AND PropertyType = 'Residential' AND ClosePrice > 0 AND LivingArea > 0`;

// Window (anchor - startBack, anchor - endBack]. Offsets are code constants, never user input.
function windowClause(startBack: number, endBack: number): string {
  const s = Math.trunc(startBack);
  const e = Math.trunc(endBack);
  return `CloseDate > DATE_SUB(?, INTERVAL ${s} DAY) AND CloseDate <= DATE_SUB(?, INTERVAL ${e} DAY)`;
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Latest CloseDate for the city, so the report uses the data that exists.
export async function latestSaleDate(city: string): Promise<string | null> {
  const rows = await safeQuery<RowDataPacket>(
    `SELECT DATE_FORMAT(MAX(CloseDate), '%Y-%m-%d') AS through
     FROM california_sold WHERE ${BASE_WHERE} LIMIT 1`,
    [city],
  );
  return (rows[0]?.through as string | null) ?? null;
}

export async function statsForWindow(
  city: string,
  anchor: string,
  startBack: number,
  endBack: number,
): Promise<Stats | null> {
  const where = windowClause(startBack, endBack);
  const totals = await safeQuery<RowDataPacket>(
    `SELECT
       COUNT(*) AS sold,
       ROUND(AVG(ClosePrice / NULLIF(LivingArea, 0)), 0) AS ppsf,
       ROUND(AVG(DaysOnMarket), 1) AS dom,
       ROUND(AVG(ClosePrice / NULLIF(ListPrice, 0)) * 100, 1) AS list_to_close
     FROM california_sold
     WHERE ${BASE_WHERE} AND ${where}
     LIMIT 1`,
    [city, anchor, anchor],
  );
  const sold = Number(totals[0]?.sold ?? 0);
  if (sold === 0) return null;

  const median = await safeQuery<RowDataPacket>(
    `SELECT ROUND(AVG(ClosePrice), 0) AS median_price
     FROM (
       SELECT ClosePrice,
              ROW_NUMBER() OVER (ORDER BY ClosePrice) AS rn,
              COUNT(*) OVER () AS cnt
       FROM california_sold
       WHERE ${BASE_WHERE} AND ${where}
     ) ranked
     WHERE rn IN (FLOOR((cnt + 1) / 2), CEIL((cnt + 1) / 2))
     LIMIT 1`,
    [city, anchor, anchor],
  );
  // Median query params are repeated because the window appears inside the subquery.
  const row = totals[0]!;
  return {
    sold,
    medianClosePrice: Number(median[0]?.median_price ?? 0),
    avgPricePerSqft: Number(row.ppsf),
    avgDaysOnMarket: Number(row.dom),
    listToClosePct: Number(row.list_to_close),
  };
}

export async function buildCityReport(city: string): Promise<CityReport> {
  const dataThrough = await latestSaleDate(city);
  if (!dataThrough) {
    return { city, dataThrough: null, weekStart: null, thisWeek: null, baseline: null, baselineWeeks: BASELINE_WEEKS };
  }
  const thisWeek = await statsForWindow(city, dataThrough, WEEK_DAYS, 0);
  const baseline = await statsForWindow(
    city,
    dataThrough,
    WEEK_DAYS + BASELINE_WEEKS * 7,
    WEEK_DAYS,
  );
  return {
    city,
    dataThrough,
    weekStart: addDays(dataThrough, -(WEEK_DAYS - 1)),
    thisWeek,
    baseline,
    baselineWeeks: BASELINE_WEEKS,
  };
}

// Caps the number of cities per report, then builds each one.
export async function buildWeeklyReport(cities: string[]): Promise<CityReport[]> {
  const clean = enforceRowLimit(cities.map((c) => c.trim()).filter(Boolean));
  const reports: CityReport[] = [];
  for (const city of clean) {
    reports.push(await buildCityReport(city));
  }
  return reports;
}

const isMain =
  Boolean(process.argv[1]) &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1]!);

if (isMain) {
  const [cityArg, toArg] = process.argv.slice(2);
  if (!cityArg) {
    console.error("Usage: node marketReport.ts <City[,City]> [recipient@email]");
    process.exitCode = 1;
  } else {
    try {
      const reports = await buildWeeklyReport(cityArg.split(","));
      console.log(renderReportText(reports));
      if (toArg) {
        const { draft } = draftEmail(toArg, reportSubject(reports), renderReportHtml(reports));
        console.log(`\n${previewDraft(draft)}`);
        console.log(`To send this exact draft, run: node send.ts ${draft.id} --send`);
      }
    } catch (err) {
      console.error(`Error: ${(err as Error).message}`);
      process.exitCode = 1;
    } finally {
      await pool.end();
    }
  }
}
