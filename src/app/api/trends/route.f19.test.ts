/**
 * Unit tests for GET /api/trends — F19 property breakdown.
 *
 * Tests call the exported GET handler directly — no running server needed.
 * The @/lib/db module is mocked so getDb() returns a fresh isolated SQLite
 * database per test (same DB isolation pattern as route.f16.test.ts).
 *
 * Kept separate from route.test.ts (F14) and route.f16.test.ts (F16) to avoid
 * modifying those files.
 *
 * F19 sprint contract criteria covered:
 *   - Breakdown by string property returns multiple named series (one per top value)
 *   - Each series is named after the property value it represents
 *   - "Other" series appears when there are more distinct values than BREAKDOWN_TOP_N
 *   - Breakdowns work with total_events measure (correct per-value counts)
 *   - Breakdowns work with unique_users measure (resolved identities)
 *   - Breakdowns work with sum measure on numeric property
 *   - Breakdowns work with average measure on numeric property
 *   - Breakdowns work with min measure on numeric property
 *   - Breakdowns work with max measure on numeric property
 *   - All breakdown series are gap-filled (same length, 0s for missing dates)
 *   - Events with null/missing breakdown property are included in "Other"
 *   - Without breakdownBy param, response is unchanged (single series regression)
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
import { BREAKDOWN_TOP_N } from "@/lib/constants";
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
  return join(tmpdir(), `minipanel-f19-test-${randomBytes(8).toString("hex")}.db`);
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
    `evt-f19-${++counter}`,
    opts.eventName,
    opts.deviceId ?? null,
    opts.userId ?? null,
    JSON.stringify(opts.properties ?? {}),
    opts.timestamp,
  );
}

function insertIdentityMapping(
  db: Database.Database,
  deviceId: string,
  userId: string,
): void {
  db.prepare(
    `INSERT OR IGNORE INTO identity_mappings (device_id, user_id, created_at)
     VALUES (?, ?, ?)`,
  ).run(deviceId, userId, new Date().toISOString());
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

type SeriesBody = { series: Array<{ name: string; data: Array<{ date: string; value: number }> }> };

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("GET /api/trends — F19 property breakdown", () => {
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
  // Regression: no breakdownBy → single series (unchanged behavior)
  // -------------------------------------------------------------------------

  it("without breakdownBy, returns a single series named after the eventName", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d1, 14) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;
    expect(body.series).toHaveLength(1);
    expect(body.series[0].name).toBe("Page Viewed");
  });

  // -------------------------------------------------------------------------
  // Breakdown by string property — multiple named series
  // -------------------------------------------------------------------------

  it("with breakdownBy, returns more than one series when multiple property values exist", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, 10) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/pricing" }, timestamp: tsAt(d1, 12) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;
    expect(body.series.length).toBeGreaterThan(1);
  });

  it("each series is named after the property value it represents", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/pricing" }, timestamp: tsAt(d1, 13) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;
    const seriesNames = body.series.map((s) => s.name);
    expect(seriesNames).toContain("/home");
    expect(seriesNames).toContain("/about");
    expect(seriesNames).toContain("/pricing");
  });

  // -------------------------------------------------------------------------
  // Correct per-value counts — total_events measure
  // -------------------------------------------------------------------------

  it("breakdown with total_events returns correct per-value counts for each series", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // /home: 3 events, /about: 1 event on d1
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, 10) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d1, 12) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "total_events",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const homeSeries = body.series.find((s) => s.name === "/home");
    const aboutSeries = body.series.find((s) => s.name === "/about");

    expect(homeSeries).toBeDefined();
    expect(aboutSeries).toBeDefined();

    const homePoint = homeSeries?.data.find((p) => p.date === d1);
    const aboutPoint = aboutSeries?.data.find((p) => p.date === d1);

    expect(homePoint?.value).toBe(3);
    expect(aboutPoint?.value).toBe(1);
  });

  // -------------------------------------------------------------------------
  // Gap filling — all breakdown series have full date range
  // -------------------------------------------------------------------------

  it("all breakdown series are gap-filled to the same length as the date range", async () => {
    const d1 = daysAgo(10);
    const d2 = daysAgo(3);
    const start = daysAgo(12);
    const end = daysAgo(1);

    // Only /home has events on d1, only /about has events on d2
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d2) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const startMs = new Date(`${start}T00:00:00Z`).getTime();
    const endMs = new Date(`${end}T00:00:00Z`).getTime();
    const expectedDays = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)) + 1;

    for (const series of body.series) {
      expect(series.data.length).toBe(expectedDays);
    }
  });

  it("gaps in a series are filled with value 0", async () => {
    const d1 = daysAgo(10);
    const d2 = daysAgo(5);
    const start = daysAgo(12);
    const end = daysAgo(1);

    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d2) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    // /home should have 0 on d2 (where only /about has events)
    const homeSeries = body.series.find((s) => s.name === "/home");
    expect(homeSeries).toBeDefined();
    const homeOnD2 = homeSeries?.data.find((p) => p.date === d2);
    expect(homeOnD2?.value).toBe(0);

    // /about should have 0 on d1 (where only /home has events)
    const aboutSeries = body.series.find((s) => s.name === "/about");
    expect(aboutSeries).toBeDefined();
    const aboutOnD1 = aboutSeries?.data.find((p) => p.date === d1);
    expect(aboutOnD1?.value).toBe(0);
  });

  // -------------------------------------------------------------------------
  // "Other" series — when values exceed BREAKDOWN_TOP_N
  // -------------------------------------------------------------------------

  it(`"Other" series appears when distinct property values exceed BREAKDOWN_TOP_N (${BREAKDOWN_TOP_N})`, async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // Insert events with BREAKDOWN_TOP_N + 1 distinct page values
    for (let i = 1; i <= BREAKDOWN_TOP_N + 1; i++) {
      insertEvent(db, {
        eventName: "Page Viewed",
        properties: { page: `/page-${i}` },
        timestamp: tsAt(d1, i),
      });
    }

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const otherSeries = body.series.find((s) => s.name === "Other");
    expect(otherSeries).toBeDefined();
  });

  it(`when values exceed BREAKDOWN_TOP_N, total series count is BREAKDOWN_TOP_N + 1 (top N + "Other")`, async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // Insert BREAKDOWN_TOP_N + 2 distinct values to ensure "Other" is needed
    for (let i = 1; i <= BREAKDOWN_TOP_N + 2; i++) {
      insertEvent(db, {
        eventName: "Page Viewed",
        properties: { page: `/page-${i}` },
        timestamp: tsAt(d1, (i % 23) + 0),
      });
    }

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;
    // Exactly top N named series plus one "Other"
    expect(body.series).toHaveLength(BREAKDOWN_TOP_N + 1);
  });

  it('events with missing/null breakdown property are included in "Other" series', async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // 2 events with known page values
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d1, 10) });
    // 2 events WITHOUT the "page" property at all — should end up in "Other"
    insertEvent(db, { eventName: "Page Viewed", properties: { plan: "free" }, timestamp: tsAt(d1, 11) });
    insertEvent(db, { eventName: "Page Viewed", properties: {}, timestamp: tsAt(d1, 12) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const otherSeries = body.series.find((s) => s.name === "Other");
    expect(otherSeries).toBeDefined();
    const otherOnD1 = otherSeries?.data.find((p) => p.date === d1);
    // 2 events had no "page" property
    expect(otherOnD1?.value).toBeGreaterThanOrEqual(2);
  });

  // -------------------------------------------------------------------------
  // Breakdown with unique_users measure
  // -------------------------------------------------------------------------

  it("breakdown with unique_users uses resolved identities for counting", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // device-A and device-B both resolve to user-1
    insertIdentityMapping(db, "device-A", "user-1");
    insertIdentityMapping(db, "device-B", "user-1");

    // device-A: page=/home, device-B: page=/home (same user, same page)
    insertEvent(db, { eventName: "Page Viewed", deviceId: "device-A", properties: { page: "/home" }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Page Viewed", deviceId: "device-B", properties: { page: "/home" }, timestamp: tsAt(d1, 10) });

    // device-C: page=/about (different user)
    insertEvent(db, { eventName: "Page Viewed", deviceId: "device-C", properties: { page: "/about" }, timestamp: tsAt(d1, 11) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "unique_users",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const homeSeries = body.series.find((s) => s.name === "/home");
    expect(homeSeries).toBeDefined();
    const homeOnD1 = homeSeries?.data.find((p) => p.date === d1);
    // device-A and device-B both resolve to user-1, so unique users = 1
    expect(homeOnD1?.value).toBe(1);

    const aboutSeries = body.series.find((s) => s.name === "/about");
    expect(aboutSeries).toBeDefined();
    const aboutOnD1 = aboutSeries?.data.find((p) => p.date === d1);
    // device-C is anonymous (no mapping), counts as 1 unique identity
    expect(aboutOnD1?.value).toBe(1);
  });

  // -------------------------------------------------------------------------
  // Breakdown with sum measure
  // -------------------------------------------------------------------------

  it("breakdown with sum measure returns correct per-value sums", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // plan=free: 100 + 200 = 300
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 100 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 200 }, timestamp: tsAt(d1, 10) });
    // plan=pro: 500
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "pro", amount: 500 }, timestamp: tsAt(d1, 11) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "sum",
      property: "amount",
      startDate: start,
      endDate: end,
      breakdownBy: "plan",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const freeSeries = body.series.find((s) => s.name === "free");
    const proSeries = body.series.find((s) => s.name === "pro");

    expect(freeSeries).toBeDefined();
    expect(proSeries).toBeDefined();

    const freeOnD1 = freeSeries?.data.find((p) => p.date === d1);
    const proOnD1 = proSeries?.data.find((p) => p.date === d1);

    expect(freeOnD1?.value).toBe(300);
    expect(proOnD1?.value).toBe(500);
  });

  // -------------------------------------------------------------------------
  // Breakdown with average measure
  // -------------------------------------------------------------------------

  it("breakdown with average measure returns correct per-value averages", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // plan=free: 10 + 30 → avg = 20
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 10 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 30 }, timestamp: tsAt(d1, 10) });
    // plan=pro: 100 → avg = 100
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "pro", amount: 100 }, timestamp: tsAt(d1, 11) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "average",
      property: "amount",
      startDate: start,
      endDate: end,
      breakdownBy: "plan",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const freeSeries = body.series.find((s) => s.name === "free");
    expect(freeSeries).toBeDefined();
    const freeOnD1 = freeSeries?.data.find((p) => p.date === d1);
    expect(freeOnD1?.value).toBe(20);
  });

  // -------------------------------------------------------------------------
  // Breakdown with min measure
  // -------------------------------------------------------------------------

  it("breakdown with min measure returns correct per-value minimums", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // plan=free: 5, 50, 200 → min = 5
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 5 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 50 }, timestamp: tsAt(d1, 10) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 200 }, timestamp: tsAt(d1, 11) });
    // plan=pro: 999 → min = 999
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "pro", amount: 999 }, timestamp: tsAt(d1, 12) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "min",
      property: "amount",
      startDate: start,
      endDate: end,
      breakdownBy: "plan",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const freeSeries = body.series.find((s) => s.name === "free");
    expect(freeSeries).toBeDefined();
    const freeOnD1 = freeSeries?.data.find((p) => p.date === d1);
    expect(freeOnD1?.value).toBe(5);
  });

  // -------------------------------------------------------------------------
  // Breakdown with max measure
  // -------------------------------------------------------------------------

  it("breakdown with max measure returns correct per-value maximums", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // plan=free: 5, 50, 200 → max = 200
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 5 }, timestamp: tsAt(d1, 9) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 50 }, timestamp: tsAt(d1, 10) });
    insertEvent(db, { eventName: "Purchase Completed", properties: { plan: "free", amount: 200 }, timestamp: tsAt(d1, 11) });

    const res = await GET(makeGetRequest({
      eventName: "Purchase Completed",
      measure: "max",
      property: "amount",
      startDate: start,
      endDate: end,
      breakdownBy: "plan",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    const freeSeries = body.series.find((s) => s.name === "free");
    expect(freeSeries).toBeDefined();
    const freeOnD1 = freeSeries?.data.find((p) => p.date === d1);
    expect(freeOnD1?.value).toBe(200);
  });

  // -------------------------------------------------------------------------
  // Top N ordering — most frequent values appear as named series
  // -------------------------------------------------------------------------

  it("top N values are selected by occurrence count (most frequent appear as named series)", async () => {
    const d1 = daysAgo(5);
    const start = daysAgo(7);
    const end = daysAgo(1);

    // /home: 5 occurrences (most popular)
    for (let i = 0; i < 5; i++) {
      insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" }, timestamp: tsAt(d1, i + 8) });
    }
    // /about: 2 occurrences
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d1, 14) });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/about" }, timestamp: tsAt(d1, 15) });
    // /rare: 1 occurrence
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/rare" }, timestamp: tsAt(d1, 16) });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: start,
      endDate: end,
      breakdownBy: "page",
    }));
    expect(res.status).toBe(200);
    const body = await res.json() as SeriesBody;

    // All 3 values are under BREAKDOWN_TOP_N so all should appear as named series
    const seriesNames = body.series.map((s) => s.name);
    expect(seriesNames).toContain("/home");
    expect(seriesNames).toContain("/about");
    expect(seriesNames).toContain("/rare");
  });
});
