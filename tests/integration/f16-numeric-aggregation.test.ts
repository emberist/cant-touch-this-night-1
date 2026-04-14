/**
 * F16 — Integration tests for numeric aggregation (GET /api/trends) and
 * property metadata (GET /api/events/properties) route handlers.
 *
 * Covers the "Integration gaps" criteria from features/F16-tests-1.md:
 *   - GET /api/events/properties?eventName=Page+Viewed returns JSON with top-level 'properties' array
 *   - GET /api/events/properties (no eventName) returns 400 with JSON containing 'error'
 *   - GET /api/trends?eventName=Purchase+Completed&measure=sum&property=amount returns series[0].data with date/value
 *   - GET /api/trends?eventName=Purchase+Completed&measure=sum (no property) returns 400 with JSON containing 'error'
 *   - GET /api/trends?eventName=Page+Viewed&measure=total_events returns 200 (regression)
 *   - GET /api/trends?eventName=Page+Viewed&measure=unique_users returns 200 (regression)
 *
 * Pattern: mock @/lib/db so the route gets an isolated temp DB.
 * The route handlers are imported directly — no server startup required.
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
import { GET as propertiesGET } from "@/app/api/events/properties/route";
import { GET as trendsGET } from "@/app/api/trends/route";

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
  return join(tmpdir(), `minipanel-f16-int-${randomBytes(8).toString("hex")}.db`);
}

function makePropertiesRequest(params: Record<string, string> = {}): Request {
  const url = new URL("http://localhost:3000/api/events/properties");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString(), { method: "GET" });
}

function makeTrendsRequest(params: Record<string, string> = {}): Request {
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

describe("F16 — integration (HTTP contract verification)", () => {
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
  // /api/events/properties checks
  // -------------------------------------------------------------------------

  // HTTP check: GET /api/events/properties?eventName=Page+Viewed returns JSON with 'properties' array
  it("GET /api/events/properties?eventName=Page Viewed returns JSON with top-level 'properties' array", async () => {
    insertEvent(db, {
      eventName: "Page Viewed",
      properties: { page: "/home", duration: 30 },
      timestamp: "2026-04-10T12:00:00.000Z",
    });

    const res = await propertiesGET(makePropertiesRequest({ eventName: "Page Viewed" }));

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.properties)).toBe(true);
    // Verify it has the expected shape: each entry has key and type fields
    const props = body.properties as Array<{ key: string; type: string }>;
    expect(props.length).toBeGreaterThan(0);
    for (const p of props) {
      expect(typeof p.key).toBe("string");
      expect(["string", "number"]).toContain(p.type);
    }
  });

  // HTTP check: GET /api/events/properties (no eventName) returns 400 with JSON containing 'error'
  it("GET /api/events/properties (no eventName) returns status 400 with 'error' in JSON", async () => {
    const res = await propertiesGET(makePropertiesRequest());

    expect(res.status).toBe(400);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // /api/trends numeric aggregation checks
  // -------------------------------------------------------------------------

  // HTTP check: GET /api/trends?eventName=Purchase+Completed&measure=sum&property=amount
  // returns JSON with series[0].data containing objects with 'date' and 'value' keys
  it("GET /api/trends with measure=sum&property=amount returns series[0].data with date and value keys", async () => {
    insertEvent(db, {
      eventName: "Purchase Completed",
      properties: { amount: 150 },
      timestamp: "2026-04-10T12:00:00.000Z",
    });
    insertEvent(db, {
      eventName: "Purchase Completed",
      properties: { amount: 75 },
      timestamp: "2026-04-10T15:00:00.000Z",
    });

    const res = await trendsGET(makeTrendsRequest({
      eventName: "Purchase Completed",
      measure: "sum",
      property: "amount",
      startDate: "2026-04-10",
      endDate: "2026-04-10",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as { series: Array<{ name: string; data: Array<{ date: string; value: number }> }> };
    expect(Array.isArray(body.series)).toBe(true);
    expect(body.series.length).toBeGreaterThan(0);

    const data = body.series[0].data;
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    // Each data point has 'date' (string) and 'value' (number)
    expect(typeof data[0].date).toBe("string");
    expect(typeof data[0].value).toBe("number");
    // The sum for 2026-04-10 should be 150 + 75 = 225
    expect(data.find((p) => p.date === "2026-04-10")?.value).toBe(225);
  });

  // HTTP check: GET /api/trends?eventName=Purchase+Completed&measure=sum (no property) returns 400
  it("GET /api/trends with measure=sum and no property returns status 400 with 'error'", async () => {
    const res = await trendsGET(makeTrendsRequest({
      eventName: "Purchase Completed",
      measure: "sum",
    }));

    expect(res.status).toBe(400);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // HTTP check: GET /api/trends?eventName=Page+Viewed&measure=total_events returns 200 (regression)
  it("GET /api/trends?measure=total_events returns 200 with series array (regression)", async () => {
    insertEvent(db, {
      eventName: "Page Viewed",
      timestamp: "2026-04-10T12:00:00.000Z",
    });

    const res = await trendsGET(makeTrendsRequest({
      eventName: "Page Viewed",
      measure: "total_events",
      startDate: "2026-04-10",
      endDate: "2026-04-10",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as { series: unknown[] };
    expect(Array.isArray(body.series)).toBe(true);
    expect(body.series.length).toBeGreaterThan(0);
  });

  // HTTP check: GET /api/trends?eventName=Page+Viewed&measure=unique_users returns 200 (regression)
  it("GET /api/trends?measure=unique_users returns 200 with series array (regression)", async () => {
    insertEvent(db, {
      eventName: "Page Viewed",
      deviceId: "dev-1",
      timestamp: "2026-04-10T12:00:00.000Z",
    });

    const res = await trendsGET(makeTrendsRequest({
      eventName: "Page Viewed",
      measure: "unique_users",
      startDate: "2026-04-10",
      endDate: "2026-04-10",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as { series: unknown[] };
    expect(Array.isArray(body.series)).toBe(true);
    expect(body.series.length).toBeGreaterThan(0);
  });
});
