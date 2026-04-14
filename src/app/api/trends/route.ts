/**
 * GET /api/trends
 *
 * Computes event volume over time, supporting total_events and unique_users
 * measures with daily or weekly granularity. Identity resolution is applied
 * on the read path for unique_users.
 *
 * F14 scope: total_events and unique_users measures only.
 * Numeric aggregation (sum/average/min/max) and breakdowns are F15/F16.
 */

import { DEFAULT_DATE_RANGE_DAYS } from "@/lib/constants";
import { getDb } from "@/lib/db";
import type {
  ApiErrorResponse,
  TrendsDataPoint,
  TrendsGranularity,
  TrendsMeasure,
  TrendsResponse,
  TrendsSeries,
} from "@/lib/types/api";

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

/** Returns today's date as YYYY-MM-DD (UTC). */
function todayUTC(): string {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

/** Returns the date that is `n` days before today as YYYY-MM-DD (UTC). */
function daysAgoUTC(n: number): string {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/**
 * Returns the Monday of the ISO week containing `dateStr` (YYYY-MM-DD).
 * Uses UTC arithmetic to avoid daylight-saving issues.
 */
function getMondayOfWeek(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  const dow = d.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysBack = (dow + 6) % 7; // Mon→0, Tue→1, ..., Sun→6
  d.setUTCDate(d.getUTCDate() - daysBack);
  return d.toISOString().slice(0, 10);
}

/** Generates all YYYY-MM-DD strings from startDate to endDate (inclusive). */
function generateDailyBuckets(startDate: string, endDate: string): string[] {
  const buckets: string[] = [];
  const end = new Date(`${endDate}T12:00:00Z`);
  const cur = new Date(`${startDate}T12:00:00Z`);
  while (cur <= end) {
    buckets.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return buckets;
}

/**
 * Generates all weekly Monday bucket dates for the range [startDate, endDate].
 * Each bucket date is the Monday of the ISO week.
 */
function generateWeeklyBuckets(startDate: string, endDate: string): string[] {
  const buckets: string[] = [];
  const startMonday = getMondayOfWeek(startDate);
  const endMonday = getMondayOfWeek(endDate);
  const end = new Date(`${endMonday}T12:00:00Z`);
  const cur = new Date(`${startMonday}T12:00:00Z`);
  while (cur <= end) {
    buckets.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 7);
  }
  return buckets;
}

// ---------------------------------------------------------------------------
// Row types
// ---------------------------------------------------------------------------

type BucketRow = { bucket: string; value: number };

// ---------------------------------------------------------------------------
// GET handler
// ---------------------------------------------------------------------------

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);

  const eventName = url.searchParams.get("eventName");
  if (eventName === null || eventName.trim() === "") {
    return Response.json(
      {
        error: "eventName is required and must be a non-empty string",
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const rawMeasure = url.searchParams.get("measure") ?? "total_events";
  const measure = rawMeasure as TrendsMeasure;

  // For numeric aggregation measures, a property parameter is required.
  const numericMeasures: TrendsMeasure[] = ["sum", "average", "min", "max"];
  if (numericMeasures.includes(measure)) {
    const property = url.searchParams.get("property");
    if (property === null || property.trim() === "") {
      return Response.json(
        {
          error: `Measure '${measure}' requires a 'property' query parameter`,
        } satisfies ApiErrorResponse,
        { status: 400 },
      );
    }
  }

  const property = url.searchParams.get("property") ?? null;

  const rawGranularity = url.searchParams.get("granularity") ?? "daily";
  const granularity = rawGranularity as TrendsGranularity;

  const today = todayUTC();
  const startDate =
    url.searchParams.get("startDate") ??
    daysAgoUTC(DEFAULT_DATE_RANGE_DAYS - 1);
  const endDate = url.searchParams.get("endDate") ?? today;

  const db = getDb();

  // Build a map from bucket-date → value using a single SQL aggregation query.
  const resultMap = new Map<string, number>();

  if (measure === "total_events") {
    if (granularity === "daily") {
      const rows = db
        .prepare<unknown[], BucketRow>(
          `SELECT date(timestamp) AS bucket,
                  COUNT(*) AS value
           FROM events
           WHERE event_name = ?
             AND date(timestamp) >= ?
             AND date(timestamp) <= ?
           GROUP BY bucket`,
        )
        .all(eventName, startDate, endDate);
      for (const row of rows) {
        resultMap.set(row.bucket, row.value);
      }
    } else {
      // Weekly — bucket date is the Monday of the week.
      // Formula: date(ts, '-N days') where N = (dow + 6) % 7
      const rows = db
        .prepare<unknown[], BucketRow>(
          `SELECT date(timestamp, '-' || ((strftime('%w', timestamp) + 6) % 7) || ' days') AS bucket,
                  COUNT(*) AS value
           FROM events
           WHERE event_name = ?
             AND date(timestamp) >= ?
             AND date(timestamp) <= ?
           GROUP BY bucket`,
        )
        .all(eventName, startDate, endDate);
      for (const row of rows) {
        resultMap.set(row.bucket, row.value);
      }
    }
  } else if (measure === "unique_users") {
    // unique_users — resolved identity = COALESCE(e.user_id, im.user_id, e.device_id).
    // Resolution order matches resolveUserId: explicit user_id first, then mapped, then device.
    if (granularity === "daily") {
      const rows = db
        .prepare<unknown[], BucketRow>(
          `SELECT date(e.timestamp) AS bucket,
                  COUNT(DISTINCT COALESCE(e.user_id, im.user_id, e.device_id)) AS value
           FROM events e
           LEFT JOIN identity_mappings im ON e.device_id = im.device_id
           WHERE e.event_name = ?
             AND date(e.timestamp) >= ?
             AND date(e.timestamp) <= ?
           GROUP BY bucket`,
        )
        .all(eventName, startDate, endDate);
      for (const row of rows) {
        resultMap.set(row.bucket, row.value);
      }
    } else {
      const rows = db
        .prepare<unknown[], BucketRow>(
          `SELECT date(e.timestamp, '-' || ((strftime('%w', e.timestamp) + 6) % 7) || ' days') AS bucket,
                  COUNT(DISTINCT COALESCE(e.user_id, im.user_id, e.device_id)) AS value
           FROM events e
           LEFT JOIN identity_mappings im ON e.device_id = im.device_id
           WHERE e.event_name = ?
             AND date(e.timestamp) >= ?
             AND date(e.timestamp) <= ?
           GROUP BY bucket`,
        )
        .all(eventName, startDate, endDate);
      for (const row of rows) {
        resultMap.set(row.bucket, row.value);
      }
    }
  } else {
    // Numeric aggregation: sum / average / min / max
    // property is guaranteed non-null here (validated above).
    const prop = property as string;

    const sqlAgg =
      measure === "sum"
        ? "SUM(CAST(json_extract(properties, '$.' || ?) AS REAL))"
        : measure === "average"
          ? "AVG(CAST(json_extract(properties, '$.' || ?) AS REAL))"
          : measure === "min"
            ? "MIN(CAST(json_extract(properties, '$.' || ?) AS REAL))"
            : "MAX(CAST(json_extract(properties, '$.' || ?) AS REAL))";

    // Only include rows where the property exists and is numeric.
    const numericFilter = `json_extract(properties, '$.' || ?) IS NOT NULL
             AND typeof(json_extract(properties, '$.' || ?)) IN ('integer', 'real')`;

    if (granularity === "daily") {
      const rows = db
        .prepare<unknown[], BucketRow>(
          `SELECT date(timestamp) AS bucket,
                  ${sqlAgg} AS value
           FROM events
           WHERE event_name = ?
             AND date(timestamp) >= ?
             AND date(timestamp) <= ?
             AND ${numericFilter}
           GROUP BY bucket`,
        )
        .all(prop, eventName, startDate, endDate, prop, prop);
      for (const row of rows) {
        // Round average to 2 decimal places for cleaner output
        resultMap.set(
          row.bucket,
          measure === "average" ? Math.round(row.value * 100) / 100 : row.value,
        );
      }
    } else {
      const rows = db
        .prepare<unknown[], BucketRow>(
          `SELECT date(timestamp, '-' || ((strftime('%w', timestamp) + 6) % 7) || ' days') AS bucket,
                  ${sqlAgg} AS value
           FROM events
           WHERE event_name = ?
             AND date(timestamp) >= ?
             AND date(timestamp) <= ?
             AND ${numericFilter}
           GROUP BY bucket`,
        )
        .all(prop, eventName, startDate, endDate, prop, prop);
      for (const row of rows) {
        resultMap.set(
          row.bucket,
          measure === "average" ? Math.round(row.value * 100) / 100 : row.value,
        );
      }
    }
  }

  // Generate the full ordered bucket list and fill gaps with 0.
  const buckets =
    granularity === "daily"
      ? generateDailyBuckets(startDate, endDate)
      : generateWeeklyBuckets(startDate, endDate);

  const data: TrendsDataPoint[] = buckets.map((date) => ({
    date,
    value: resultMap.get(date) ?? 0,
  }));

  const series: TrendsSeries[] = [{ name: eventName, data }];

  return Response.json({ series } satisfies TrendsResponse);
}
