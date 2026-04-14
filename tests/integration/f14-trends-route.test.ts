/**
 * F14 — Integration tests for GET /api/trends route handler.
 *
 * Covers the "Integration gaps" criteria from features/F14-tests-1.md:
 *   - GET /api/trends?eventName=<name> returns 200 with { series: [...] }
 *   - GET /api/trends (no eventName) returns 400 with { error: ... }
 *   - GET /api/trends?eventName=<name>&measure=unique_users returns series[0].data with date/value
 *   - GET /api/trends?eventName=<name>&granularity=weekly returns fewer points than daily
 *
 * Pattern: mock @/lib/db so the route gets an isolated temp DB.
 * The route handler is imported directly — no server startup required.
 */

import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(),
  closeDb: vi.fn(),
}));

import { getDb } from "@/lib/db";
import { GET } from "@/app/api/trends/route";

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

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-f14-int-${randomBytes(8).toString("hex")}.db`);
}

function makeGetRequest(params: Record<string, string> = {}): Request {
  const url = new URL("http://localhost:3000/api/trends");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString(), { method: "GET" });
}

function insertEvent(
  db: Database.Database,
  opts: {
    id: string;
    eventName: string;
    deviceId?: string | null;
    userId?: string | null;
    timestamp: string;
  },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(opts.id, opts.eventName, opts.deviceId ?? null, opts.userId ?? null, "{}", opts.timestamp);
}

function insertMapping(db: Database.Database, deviceId: string, userId: string): void {
  db.prepare(
    "INSERT OR IGNORE INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
  ).run(deviceId, userId, new Date().toISOString());
}

describe("GET /api/trends — integration (HTTP contract verification)", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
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

  // HTTP check 1: GET /api/trends?eventName=Page+Viewed returns JSON with top-level 'series' array
  it("returns 200 with top-level series array when eventName is provided", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.series)).toBe(true);
    expect((body.series as unknown[]).length).toBeGreaterThan(0);
  });

  // HTTP check 2: GET /api/trends (no eventName) returns status 400 with JSON containing 'error'
  it("returns status 400 with error field when eventName is missing", async () => {
    const res = await GET(makeGetRequest());

    expect(res.status).toBe(400);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // HTTP check 3: GET /api/trends?eventName=X&measure=unique_users returns series[0].data with date/value
  it("returns series[0].data array with date and value keys for unique_users measure", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });
    insertEvent(db, { id: "e2", eventName: "Page Viewed", deviceId: "dev-2", timestamp: "2026-04-01T14:00:00.000Z" });
    insertMapping(db, "dev-1", "user-1");
    insertMapping(db, "dev-2", "user-1");

    const res = await GET(makeGetRequest({
      eventName: "Page Viewed",
      measure: "unique_users",
      startDate: "2026-04-01",
      endDate: "2026-04-01",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    expect(Array.isArray(body.series)).toBe(true);
    expect(body.series.length).toBeGreaterThan(0);
    const data = body.series[0].data;
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(typeof data[0].date).toBe("string");
    expect(typeof data[0].value).toBe("number");
    // 2 devices mapping to same user = 1 unique user
    expect(data.find((p) => p.date === "2026-04-01")?.value).toBe(1);
  });

  // HTTP check 4: GET /api/trends?eventName=X&granularity=weekly returns fewer data points than daily
  it("weekly granularity returns fewer data points than daily for the same date range", async () => {
    // Insert events spread across multiple weeks
    const dates = ["2026-04-01", "2026-04-05", "2026-04-08", "2026-04-12", "2026-04-15", "2026-04-19"];
    for (let i = 0; i < dates.length; i++) {
      insertEvent(db, { id: `e${i}`, eventName: "Page Viewed", deviceId: `dev-${i}`, timestamp: `${dates[i]}T12:00:00.000Z` });
    }

    const [resDaily, resWeekly] = await Promise.all([
      GET(makeGetRequest({ eventName: "Page Viewed", granularity: "daily", startDate: "2026-04-01", endDate: "2026-04-19" })),
      GET(makeGetRequest({ eventName: "Page Viewed", granularity: "weekly", startDate: "2026-04-01", endDate: "2026-04-19" })),
    ]);

    expect(resDaily.status).toBe(200);
    expect(resWeekly.status).toBe(200);

    const bodyDaily = await resDaily.json() as { series: Array<{ data: unknown[] }> };
    const bodyWeekly = await resWeekly.json() as { series: Array<{ data: unknown[] }> };

    const dailyCount = bodyDaily.series[0].data.length;
    const weeklyCount = bodyWeekly.series[0].data.length;

    expect(dailyCount).toBe(19); // Apr 1 through Apr 19 = 19 days
    expect(weeklyCount).toBeLessThan(dailyCount);
  });
});
