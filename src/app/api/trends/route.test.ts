/**
 * Unit tests for GET /api/trends (src/app/api/trends/route.ts).
 *
 * Tests call the exported GET handler directly — no running server needed.
 * The @/lib/db module is mocked so getDb() returns a fresh isolated SQLite
 * database per test (same DB isolation pattern as the other route tests).
 *
 * F14 sprint contract criteria covered:
 *   - Missing eventName → 400 with error field
 *   - Response shape: top-level 'series' array with data[].date / data[].value
 *   - Daily total_events: correct counts per day, filtered by eventName
 *   - Missing dates filled with 0 (no gaps in series)
 *   - Correct number of data points for a given daily date range
 *   - unique_users with identity resolution (2 devices → 1 user = 1 unique)
 *   - unique_users ≤ total_events for the same day
 *   - unique_users with explicit userId on event
 *   - Weekly granularity groups events from the same week into one bucket
 *   - Weekly produces fewer data points than daily for the same range
 *   - Weekly bucket dates are the Monday of the week
 *   - Date range filtering excludes out-of-range events
 *   - Defaults to last 30 days when no date params provided
 *   - Default series has ~30 daily data points
 *   - Defaults to daily granularity
 *   - Defaults to total_events measure
 *   - All-zero series when no events exist in the database
 *   - Series name matches the requested eventName
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock @/lib/db BEFORE importing the route under test.
// vi.mock is hoisted by Vitest, so this runs before any import statement.
// ---------------------------------------------------------------------------
vi.mock("@/lib/db", () => ({
  getDb: vi.fn(),
  closeDb: vi.fn(),
}));

import { getDb } from "@/lib/db";
// This import will fail until the generator creates the file — that is expected.
import { GET } from "./route";

// ---------------------------------------------------------------------------
// Schema SQL — mirrors src/lib/db.ts initSchema
// ---------------------------------------------------------------------------
const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS events (
    id         TEXT PRIMARY KEY,
    event_name TEXT NOT NULL,
    device_id  TEXT,
    user_id    TEXT,
    properties TEXT NOT NULL,
    timestamp  TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_events_event_name ON events (event_name);
  CREATE INDEX IF NOT EXISTS idx_events_device_id  ON events (device_id);
  CREATE INDEX IF NOT EXISTS idx_events_user_id    ON events (user_id);
  CREATE INDEX IF NOT EXISTS idx_events_timestamp  ON events (timestamp);

  CREATE TABLE IF NOT EXISTS identity_mappings (
    device_id  TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_identity_mappings_user_id ON identity_mappings (user_id);
`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-test-${randomBytes(8).toString("hex")}.db`);
}

/** Build a GET Request with optional URL query parameters. */
function makeGetRequest(params: Record<string, string> = {}): Request {
  const url = new URL("http://localhost:3000/api/trends");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString(), { method: "GET" });
}

/** Insert a raw event row directly (bypasses the POST handler). */
function insertEvent(
  db: Database.Database,
  opts: {
    id: string;
    eventName: string;
    deviceId?: string | null;
    userId?: string | null;
    properties?: Record<string, unknown>;
    timestamp: string;
  },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    opts.id,
    opts.eventName,
    opts.deviceId ?? null,
    opts.userId ?? null,
    JSON.stringify(opts.properties ?? {}),
    opts.timestamp,
  );
}

/** Insert an identity mapping directly into the identity_mappings table. */
function insertMapping(db: Database.Database, deviceId: string, userId: string): void {
  db.prepare(
    "INSERT OR IGNORE INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
  ).run(deviceId, userId, new Date().toISOString());
}

/** Return an ISO 8601 full timestamp for a given YYYY-MM-DD date at a given UTC hour. */
function tsAt(date: string, hour = 12): string {
  return `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

/**
 * Return a YYYY-MM-DD string for a date N days before today (UTC).
 * Used to write tests that are relative to the current date without
 * hardcoding a specific date.
 */
function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("GET /api/trends", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
    dbPath = uniqueDbPath();
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.exec(SCHEMA_SQL);
    // Wire all getDb() calls in the route to our isolated test DB.
    vi.mocked(getDb).mockReturnValue(db);
  });

  afterEach(() => {
    try { db.close(); } catch { /* ignore */ }
    try { rmSync(dbPath, { force: true }); } catch { /* ignore */ }
    vi.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. Missing / empty eventName → 400
  // -------------------------------------------------------------------------
  it("returns 400 when eventName query parameter is missing", async () => {
    const res = await GET(makeGetRequest());

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect(body.error.length).toBeGreaterThan(0);
  });

  it("returns 400 when eventName is an empty string", async () => {
    const res = await GET(makeGetRequest({ eventName: "" }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
  });

  // -------------------------------------------------------------------------
  // 2. Response shape
  // -------------------------------------------------------------------------
  it("response body contains a top-level 'series' array", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01") });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.series)).toBe(true);
  });

  it("series[0].data contains objects with 'date' (string) and 'value' (number) keys", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01") });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));
    const body = await res.json() as { series: Array<{ data: Array<Record<string, unknown>> }> };

    expect(body.series.length).toBeGreaterThan(0);
    const point = body.series[0].data[0];
    expect(typeof point.date).toBe("string");
    expect(typeof point.value).toBe("number");
  });

  it("series[0].name matches the requested eventName", async () => {
    insertEvent(db, { id: "e1", eventName: "Button Clicked", deviceId: "dev-1", timestamp: tsAt("2026-04-01") });

    const res = await GET(makeGetRequest({
      eventName: "Button Clicked",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));
    const body = await res.json() as { series: Array<{ name: string }> };

    expect(body.series[0].name).toBe("Button Clicked");
  });

  // -------------------------------------------------------------------------
  // 3. Daily total_events — correct per-day counts
  // -------------------------------------------------------------------------
  it("returns correct event counts per day for the total_events measure", async () => {
    // 2 events on Apr 1, 1 event on Apr 2, 0 on Apr 3
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01", 10) });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt("2026-04-01", 14) });
    insertEvent(db, { id: "e3", eventName: "Page Viewed", deviceId: "dev-3", timestamp: tsAt("2026-04-02", 9) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "total_events",
      startDate: "2026-04-01",
      endDate: "2026-04-03",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const data = body.series[0].data;

    expect(data.find((p) => p.date === "2026-04-01")?.value).toBe(2);
    expect(data.find((p) => p.date === "2026-04-02")?.value).toBe(1);
    expect(data.find((p) => p.date === "2026-04-03")?.value).toBe(0); // gap-filled
  });

  it("counts only events matching the requested eventName", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01") });
    insertEvent(db, { id: "e2", eventName: "Button Clicked", deviceId: "dev-2", timestamp: tsAt("2026-04-01") });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };

    // Only 1 "Page Viewed" event on Apr 1; "Button Clicked" must not be counted
    expect(body.series[0].data.find((p) => p.date === "2026-04-01")?.value).toBe(1);
  });

  // -------------------------------------------------------------------------
  // 4. Gap filling — no missing dates in the series
  // -------------------------------------------------------------------------
  it("fills missing days with value 0 so there are no gaps in the series", async () => {
    // Events on Apr 1 and Apr 3 only (Apr 2 has none)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01") });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt("2026-04-03") });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-03",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const data = body.series[0].data;

    // All 3 days must be present
    expect(data).toHaveLength(3);
    const dates = data.map((p) => p.date);
    expect(dates).toContain("2026-04-01");
    expect(dates).toContain("2026-04-02");
    expect(dates).toContain("2026-04-03");
    expect(data.find((p) => p.date === "2026-04-02")?.value).toBe(0);
  });

  it("series contains exactly (endDate − startDate + 1) data points for daily granularity", async () => {
    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-07",
    }));
    const body = await res.json() as { series: Array<{ data: unknown[] }> };

    // 7 days: Apr 1 through Apr 7 inclusive
    expect(body.series[0].data).toHaveLength(7);
  });

  it("all-zero series is returned when no events exist in the database", async () => {
    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-03",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ value: number }> }> };

    expect(body.series).toHaveLength(1);
    expect(body.series[0].data.every((p) => p.value === 0)).toBe(true);
  });

  // -------------------------------------------------------------------------
  // 5. unique_users — identity resolution applied on read path
  // -------------------------------------------------------------------------
  it("unique_users counts each resolved identity once when two devices map to the same user", async () => {
    // device-A and device-B both map to user-1 — two events on Apr 1
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "device-A", timestamp: tsAt("2026-04-01", 10) });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "device-B", timestamp: tsAt("2026-04-01", 11) });
    insertMapping(db, "device-A", "user-1");
    insertMapping(db, "device-B", "user-1");

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "unique_users",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };

    // Both devices resolve to user-1 → 1 unique user
    expect(body.series[0].data.find((p) => p.date === "2026-04-01")?.value).toBe(1);
  });

  it("unique_users counts distinct resolved identities for mapped and anonymous devices", async () => {
    // device-A → user-1, device-B → user-2, device-C has no mapping (anonymous)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "device-A", timestamp: tsAt("2026-04-01") });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "device-B", timestamp: tsAt("2026-04-01") });
    insertEvent(db, { id: "e3", eventName: "Page Viewed", deviceId: "device-C", timestamp: tsAt("2026-04-01") });
    insertMapping(db, "device-A", "user-1");
    insertMapping(db, "device-B", "user-2");
    // device-C has no mapping — counts as its own distinct anonymous identity

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "unique_users",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };

    // user-1, user-2, device-C (anonymous) = 3 unique identities
    expect(body.series[0].data.find((p) => p.date === "2026-04-01")?.value).toBe(3);
  });

  it("unique_users is always ≤ total_events for the same day", async () => {
    // 3 events, 2 users (dev-1 fires twice)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01", 9) });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01", 14) });
    insertEvent(db, { id: "e3", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt("2026-04-01") });
    insertMapping(db, "dev-1", "user-1");
    insertMapping(db, "dev-2", "user-2");

    const [resTotal, resUnique] = await Promise.all([
      GET(makeGetRequest({ eventName: "Page Viewed", measure: "total_events", startDate: "2026-04-01", endDate: "2026-04-01" })),
      GET(makeGetRequest({ eventName: "Page Viewed", measure: "unique_users", startDate: "2026-04-01", endDate: "2026-04-01" })),
    ]);

    const bodyTotal = await resTotal.json() as { series: Array<{ data: Array<{ value: number }> }> };
    const bodyUnique = await resUnique.json() as { series: Array<{ data: Array<{ value: number }> }> };

    const totalVal = bodyTotal.series[0].data[0].value;
    const uniqueVal = bodyUnique.series[0].data[0].value;

    expect(totalVal).toBe(3);
    expect(uniqueVal).toBe(2);
    expect(uniqueVal).toBeLessThanOrEqual(totalVal);
  });

  it("unique_users counts an event with an explicit userId correctly", async () => {
    // Two events from the same user_id (no device_id)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", userId: "user-direct", timestamp: tsAt("2026-04-01", 9) });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", userId: "user-direct", timestamp: tsAt("2026-04-01", 14) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "unique_users",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };

    // Both events from the same user → 1 unique user
    expect(body.series[0].data.find((p) => p.date === "2026-04-01")?.value).toBe(1);
  });

  // -------------------------------------------------------------------------
  // 6. Weekly granularity
  // -------------------------------------------------------------------------
  it("weekly granularity groups events from the same calendar week into one bucket", async () => {
    // 3 events in the week of 2026-04-06 (Mon), 1 event in week of 2026-04-13 (Mon)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-06") });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt("2026-04-07") });
    insertEvent(db, { id: "e3", eventName: "Page Viewed", deviceId: "dev-3", timestamp: tsAt("2026-04-08") });
    insertEvent(db, { id: "e4", eventName: "Page Viewed", deviceId: "dev-4", timestamp: tsAt("2026-04-13") });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      granularity: "weekly",
      startDate: "2026-04-06",
      endDate: "2026-04-14",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const data = body.series[0].data;

    // 2 weekly buckets
    expect(data).toHaveLength(2);

    // Total across all buckets = 4 events
    const total = data.reduce((sum, p) => sum + p.value, 0);
    expect(total).toBe(4);

    // First bucket has 3 (Apr 6, 7, 8), second has 1 (Apr 13)
    expect(data.find((p) => p.value === 3)).toBeDefined();
    expect(data.find((p) => p.value === 1)).toBeDefined();
  });

  it("weekly granularity produces fewer data points than daily for the same date range", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-06") });

    const [resDaily, resWeekly] = await Promise.all([
      GET(makeGetRequest({ eventName: "Page Viewed", granularity: "daily", startDate: "2026-04-06", endDate: "2026-04-26" })),
      GET(makeGetRequest({ eventName: "Page Viewed", granularity: "weekly", startDate: "2026-04-06", endDate: "2026-04-26" })),
    ]);

    const bodyDaily = await resDaily.json() as { series: Array<{ data: unknown[] }> };
    const bodyWeekly = await resWeekly.json() as { series: Array<{ data: unknown[] }> };

    expect(bodyWeekly.series[0].data.length).toBeLessThan(bodyDaily.series[0].data.length);
  });

  it("weekly bucket date is the Monday of the ISO week", async () => {
    // April 6, 2026 is a Monday. Insert events on Apr 6 and Apr 8 (Wednesday).
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-06") });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt("2026-04-08") });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      granularity: "weekly",
      startDate: "2026-04-06",
      endDate: "2026-04-12",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const data = body.series[0].data;

    // One weekly bucket for the week of Apr 6
    expect(data).toHaveLength(1);
    // Bucket date should be the Monday: 2026-04-06
    expect(data[0].date).toBe("2026-04-06");
    expect(data[0].value).toBe(2);
  });

  // -------------------------------------------------------------------------
  // 7. Date range filtering
  // -------------------------------------------------------------------------
  it("excludes events outside the explicitly specified date range", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-03-31") });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt("2026-04-01") });
    insertEvent(db, { id: "e3", eventName: "Page Viewed", deviceId: "dev-3", timestamp: tsAt("2026-04-03") });
    insertEvent(db, { id: "e4", eventName: "Page Viewed", deviceId: "dev-4", timestamp: tsAt("2026-04-05") });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-03",
    }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const data = body.series[0].data;

    // Series only covers 3 days
    expect(data).toHaveLength(3);
    const dates = data.map((p) => p.date);
    expect(dates).not.toContain("2026-03-31");
    expect(dates).not.toContain("2026-04-05");

    // Events on Apr 1 and Apr 3 are counted; Mar 31 and Apr 5 are not
    expect(data.find((p) => p.date === "2026-04-01")?.value).toBe(1);
    expect(data.find((p) => p.date === "2026-04-02")?.value).toBe(0);
    expect(data.find((p) => p.date === "2026-04-03")?.value).toBe(1);
  });

  // -------------------------------------------------------------------------
  // 8. Default date range: last 30 days (dynamic)
  // -------------------------------------------------------------------------
  it("defaults to last 30 days when no startDate/endDate are provided", async () => {
    const recentDate = daysAgo(5);  // should be included
    const oldDate = daysAgo(60);    // should be excluded

    insertEvent(db, { id: "e-recent", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt(recentDate) });
    insertEvent(db, { id: "e-old", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt(oldDate) });

    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const data = body.series[0].data;

    // Recent event should appear in the series with value ≥ 1
    const recentPoint = data.find((p) => p.date === recentDate);
    expect(recentPoint).toBeDefined();
    expect(recentPoint!.value).toBeGreaterThanOrEqual(1);

    // Old event date (60 days ago) must not appear in the default range
    const oldPoint = data.find((p) => p.date === oldDate);
    expect(oldPoint).toBeUndefined();
  });

  it("default series has approximately 30 daily data points", async () => {
    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    const body = await res.json() as { series: Array<{ data: unknown[] }> };

    // Expect 30 or 31 data points (inclusive of today or exclusive — implementation may vary by ±1)
    expect(body.series[0].data.length).toBeGreaterThanOrEqual(29);
    expect(body.series[0].data.length).toBeLessThanOrEqual(31);
  });

  // -------------------------------------------------------------------------
  // 9. Default granularity is daily
  // -------------------------------------------------------------------------
  it("defaults to daily granularity when no granularity param is provided", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01") });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-2", timestamp: tsAt("2026-04-02") });
    insertEvent(db, { id: "e3", eventName: "Page Viewed", deviceId: "dev-3", timestamp: tsAt("2026-04-03") });

    const [resDefault, resDaily] = await Promise.all([
      GET(makeGetRequest({ eventName: "Page Viewed", startDate: "2026-04-01", endDate: "2026-04-03" })),
      GET(makeGetRequest({ eventName: "Page Viewed", granularity: "daily", startDate: "2026-04-01", endDate: "2026-04-03" })),
    ]);

    const bodyDefault = await resDefault.json() as { series: Array<{ data: unknown[] }> };
    const bodyDaily = await resDaily.json() as { series: Array<{ data: unknown[] }> };

    expect(bodyDefault.series[0].data.length).toBe(bodyDaily.series[0].data.length);
    expect(bodyDefault.series[0].data.length).toBe(3);
  });

  // -------------------------------------------------------------------------
  // 10. Default measure is total_events
  // -------------------------------------------------------------------------
  it("defaults to total_events measure when no measure param is provided", async () => {
    // 2 events from the same device on Apr 1
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01", 9) });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-1", timestamp: tsAt("2026-04-01", 14) });

    const [resDefault, resExplicit] = await Promise.all([
      GET(makeGetRequest({ eventName: "Page Viewed", startDate: "2026-04-01", endDate: "2026-04-01" })),
      GET(makeGetRequest({ eventName: "Page Viewed", measure: "total_events", startDate: "2026-04-01", endDate: "2026-04-01" })),
    ]);

    const bodyDefault = await resDefault.json() as { series: Array<{ data: Array<{ value: number }> }> };
    const bodyExplicit = await resExplicit.json() as { series: Array<{ data: Array<{ value: number }> }> };

    expect(bodyDefault.series[0].data[0].value).toBe(2);
    expect(bodyDefault.series[0].data[0].value).toBe(bodyExplicit.series[0].data[0].value);
  });
});
