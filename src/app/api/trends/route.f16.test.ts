/**
 * Unit tests for GET /api/trends — F16 numeric aggregation measures.
 *
 * Tests call the exported GET handler directly — no running server needed.
 * The @/lib/db module is mocked so getDb() returns a fresh isolated SQLite
 * database per test (same DB isolation pattern as route.test.ts).
 *
 * Kept separate from route.test.ts (F14) to avoid modifying that file.
 *
 * F16 sprint contract criteria covered:
 *   - sum measure with property param returns correct daily totals
 *   - average measure returns correct daily averages
 *   - min measure returns correct daily minimums
 *   - max measure returns correct daily maximums
 *   - sum average differ for the same data
 *   - min max differ for the same data
 *   - Missing property param for sum → 400 with error field
 *   - Missing property param for average → 400 with error field
 *   - Missing property param for min → 400 with error field
 *   - Missing property param for max → 400 with error field
 *   - Empty property param for sum → 400 with error field
 *   - Events without the specified property are excluded (not treated as 0)
 *   - Gap-filling: buckets with no events get value 0
 *   - Weekly granularity produces fewer buckets than daily
 *   - Regression: total_events measure still returns 200
 *   - Regression: unique_users measure still returns 200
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

function makeGetRequest(params: Record<string, string> = {}): Request {
  const url = new URL("http://localhost:3000/api/trends");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString(), { method: "GET" });
}

let counter = 0;

function insertEvent(
  db: Database.Database,
  opts: {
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
    `evt-${++counter}`,
    opts.eventName,
    opts.deviceId ?? null,
    opts.userId ?? null,
    JSON.stringify(opts.properties ?? {}),
    opts.timestamp,
  );
}

/** Return an ISO 8601 full timestamp for a given YYYY-MM-DD date at a given UTC hour. */
function tsAt(date: string, hour = 12): string {
  return `${date}T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

/** Return a YYYY-MM-DD string for a date N days before today (UTC). */
function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("GET /api/trends — F16 numeric aggregation", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
    counter = 0;
    dbPath = uniqueDbPath();
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.exec(SCHEMA_SQL);
    vi.mocked(getDb).mockReturnValue(db);
  });

  afterEach(() => {
    try { db.close(); } catch { /* ignore */ }
    try { rmSync(dbPath, { force: true }); } catch { /* ignore */ }
    vi.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // Missing / empty property parameter → 400
  // -------------------------------------------------------------------------

  it("returns 400 when measure is 'sum' and property param is missing", async () => {
    const res = await GET(makeGetRequest({ eventName: "Purchase Completed", measure: "sum" }));
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  it("returns 400 when measure is 'average' and property param is missing", async () => {
    const res = await GET(makeGetRequest({ eventName: "Purchase Completed", measure: "average" }));
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  it("returns 400 when measure is 'min' and property param is missing", async () => {
    const res = await GET(makeGetRequest({ eventName: "Purchase Completed", measure: "min" }));
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  it("returns 400 when measure is 'max' and property param is missing", async () => {
    const res = await GET(makeGetRequest({ eventName: "Purchase Completed", measure: "max" }));
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  it("returns 400 when measure is 'sum' and property param is an empty string", async () => {
    const res = await GET(
      makeGetRequest({ eventName: "Purchase Completed", measure: "sum", property: "" }),
    );
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  // -------------------------------------------------------------------------
  // Sum measure — correct daily totals
  // -------------------------------------------------------------------------

  it("sum measure returns correct daily totals for a numeric property", async () => {
    const d1 = daysAgo(10);
    const d2 = daysAgo(5);
    const start = daysAgo(15);
    const end = daysAgo(1);

    // d1: 10 + 20 + 30 = 60
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 10 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 20 }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 30 }, timestamp: tsAt(d1, 14) });
    // d2: 5 + 15 = 20
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 5 }, timestamp: tsAt(d2, 10) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 15 }, timestamp: tsAt(d2, 15) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "sum",
      property: "amount",
      startDate: start,
      endDate: end,
    }));
    expect(res.status).toBe(200);

    type Body = { series: Array<{ name: string; data: Array<{ date: string; value: number }> }> };
    const body = await res.json() as Body;
    expect(body.series).toHaveLength(1);

    const data = body.series[0].data;
    const pointD1 = data.find((p) => p.date === d1);
    const pointD2 = data.find((p) => p.date === d2);
    expect(pointD1?.value).toBe(60);
    expect(pointD2?.value).toBe(20);
  });

  it("sum measure returns 200 with 'series' array in response", async () => {
    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "sum",
      property: "amount",
      startDate: daysAgo(5),
      endDate: daysAgo(1),
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as { series: unknown[] };
    expect(Array.isArray(body.series)).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Average measure — correct daily averages
  // -------------------------------------------------------------------------

  it("average measure returns correct daily averages for a numeric property", async () => {
    const d1 = daysAgo(10);
    const start = daysAgo(15);
    const end = daysAgo(1);

    // d1: 10 + 20 + 30 → avg = 20
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 10 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 20 }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 30 }, timestamp: tsAt(d1, 14) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "average",
      property: "amount",
      startDate: start,
      endDate: end,
    }));
    expect(res.status).toBe(200);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const body = await res.json() as Body;
    const pointD1 = body.series[0].data.find((p) => p.date === d1);
    expect(pointD1?.value).toBe(20);
  });

  it("average and sum return different values for the same data", async () => {
    const d1 = daysAgo(8);
    const start = daysAgo(12);
    const end = daysAgo(1);

    // amounts 10 + 30 → sum=40, avg=20
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 10 }, timestamp: tsAt(d1) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 30 }, timestamp: tsAt(d1, 15) });

    const [sumRes, avgRes] = await Promise.all([
      GET(makeGetRequest({ eventName: "Purchase Completed", measure: "sum", property: "amount", startDate: start, endDate: end })),
      GET(makeGetRequest({ eventName: "Purchase Completed", measure: "average", property: "amount", startDate: start, endDate: end })),
    ]);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const sumBody = await sumRes.json() as Body;
    const avgBody = await avgRes.json() as Body;
    const sumPoint = sumBody.series[0].data.find((p) => p.date === d1);
    const avgPoint = avgBody.series[0].data.find((p) => p.date === d1);

    expect(sumPoint?.value).toBe(40);
    expect(avgPoint?.value).toBe(20);
  });

  // -------------------------------------------------------------------------
  // Min / max measures
  // -------------------------------------------------------------------------

  it("min measure returns correct daily minimums for a numeric property", async () => {
    const d1 = daysAgo(10);
    const start = daysAgo(15);
    const end = daysAgo(1);

    // d1: 10, 20, 30 → min = 10
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 10 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 20 }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 30 }, timestamp: tsAt(d1, 14) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "min",
      property: "amount",
      startDate: start,
      endDate: end,
    }));
    expect(res.status).toBe(200);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const body = await res.json() as Body;
    const pointD1 = body.series[0].data.find((p) => p.date === d1);
    expect(pointD1?.value).toBe(10);
  });

  it("max measure returns correct daily maximums for a numeric property", async () => {
    const d1 = daysAgo(10);
    const start = daysAgo(15);
    const end = daysAgo(1);

    // d1: 10, 20, 30 → max = 30
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 10 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 20 }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 30 }, timestamp: tsAt(d1, 14) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "max",
      property: "amount",
      startDate: start,
      endDate: end,
    }));
    expect(res.status).toBe(200);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const body = await res.json() as Body;
    const pointD1 = body.series[0].data.find((p) => p.date === d1);
    expect(pointD1?.value).toBe(30);
  });

  it("min and max return different values for the same data", async () => {
    const d1 = daysAgo(8);
    const start = daysAgo(12);
    const end = daysAgo(1);

    // amounts 5 and 100 → min=5, max=100
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 5 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 100 }, timestamp: tsAt(d1, 14) });

    const [minRes, maxRes] = await Promise.all([
      GET(makeGetRequest({ eventName: "Purchase Completed", measure: "min", property: "amount", startDate: start, endDate: end })),
      GET(makeGetRequest({ eventName: "Purchase Completed", measure: "max", property: "amount", startDate: start, endDate: end })),
    ]);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const minBody = await minRes.json() as Body;
    const maxBody = await maxRes.json() as Body;
    const minPoint = minBody.series[0].data.find((p) => p.date === d1);
    const maxPoint = maxBody.series[0].data.find((p) => p.date === d1);

    expect(minPoint?.value).toBe(5);
    expect(maxPoint?.value).toBe(100);
  });

  // -------------------------------------------------------------------------
  // Property exclusion — events without the property are not counted
  // -------------------------------------------------------------------------

  it("events without the specified property are excluded from sum aggregation", async () => {
    const d1 = daysAgo(10);
    const start = daysAgo(15);
    const end = daysAgo(1);

    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 100 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 50 }, timestamp: tsAt(d1, 11) });
    // This event has no "amount" property — must NOT contribute 0 to the sum
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free" }, timestamp: tsAt(d1, 13) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "sum",
      property: "amount",
      startDate: start,
      endDate: end,
    }));
    expect(res.status).toBe(200);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const body = await res.json() as Body;
    const pointD1 = body.series[0].data.find((p) => p.date === d1);
    // 100 + 50 = 150, NOT 100 + 50 + 0
    expect(pointD1?.value).toBe(150);
  });

  // -------------------------------------------------------------------------
  // Gap filling — buckets with no events get value 0
  // -------------------------------------------------------------------------

  it("buckets with no matching events are gap-filled with value 0", async () => {
    const d1 = daysAgo(10);
    const d2 = daysAgo(5);
    const start = daysAgo(12);
    const end = daysAgo(3);

    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 100 }, timestamp: tsAt(d1) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 50 }, timestamp: tsAt(d2) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "sum",
      property: "amount",
      startDate: start,
      endDate: end,
    }));
    expect(res.status).toBe(200);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const body = await res.json() as Body;
    const data = body.series[0].data;

    // All buckets between start and end should be present
    const startDateMs = new Date(start + "T00:00:00Z").getTime();
    const endDateMs = new Date(end + "T00:00:00Z").getTime();
    const expectedDays = Math.round((endDateMs - startDateMs) / (1000 * 60 * 60 * 24)) + 1;
    expect(data.length).toBe(expectedDays);

    // Any date between d1 and d2 (exclusive) must have value 0
    const gapDateObj = new Date(d1 + "T00:00:00Z");
    gapDateObj.setUTCDate(gapDateObj.getUTCDate() + 1);
    const gapDate = gapDateObj.toISOString().slice(0, 10);
    if (gapDate < d2) {
      const gapPoint = data.find((p) => p.date === gapDate);
      expect(gapPoint?.value).toBe(0);
    }
  });

  // -------------------------------------------------------------------------
  // Weekly granularity
  // -------------------------------------------------------------------------

  it("weekly granularity produces fewer buckets than daily for the same date range", async () => {
    const start = daysAgo(20);
    const end = daysAgo(1);

    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 10 }, timestamp: tsAt(daysAgo(18)) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 20 }, timestamp: tsAt(daysAgo(5)) });

    const [dailyRes, weeklyRes] = await Promise.all([
      GET(makeGetRequest({ eventName: "Purchase Completed", measure: "sum", property: "amount", startDate: start, endDate: end, granularity: "daily" })),
      GET(makeGetRequest({ eventName: "Purchase Completed", measure: "sum", property: "amount", startDate: start, endDate: end, granularity: "weekly" })),
    ]);

    expect(dailyRes.status).toBe(200);
    expect(weeklyRes.status).toBe(200);

    type Body = { series: Array<{ data: unknown[] }> };
    const dailyBody = await dailyRes.json() as Body;
    const weeklyBody = await weeklyRes.json() as Body;
    expect(weeklyBody.series[0].data.length).toBeLessThan(dailyBody.series[0].data.length);
  });

  it("weekly sum aggregates values from the same week into one bucket", async () => {
    const start = daysAgo(20);
    const end = daysAgo(1);

    // Put two events on consecutive days — they should land in the same week bucket
    const day1 = daysAgo(15);
    const day2 = daysAgo(14);
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 100 }, timestamp: tsAt(day1) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 50 }, timestamp: tsAt(day2) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "sum",
      property: "amount",
      startDate: start,
      endDate: end,
      granularity: "weekly",
    }));
    expect(res.status).toBe(200);

    type Body = { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const body = await res.json() as Body;
    // The sum across the entire date range should equal 150
    const totalSum = body.series[0].data.reduce((acc, p) => acc + p.value, 0);
    expect(totalSum).toBe(150);
  });

  // -------------------------------------------------------------------------
  // Regression: existing measures still work
  // -------------------------------------------------------------------------

  it("regression: total_events measure still returns 200 with series array", async () => {
    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "total_events",
      startDate: daysAgo(5),
      endDate: daysAgo(1),
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as { series: unknown[] };
    expect(Array.isArray(body.series)).toBe(true);
  });

  it("regression: unique_users measure still returns 200 with series array", async () => {
    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "unique_users",
      startDate: daysAgo(5),
      endDate: daysAgo(1),
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as { series: unknown[] };
    expect(Array.isArray(body.series)).toBe(true);
  });
});
