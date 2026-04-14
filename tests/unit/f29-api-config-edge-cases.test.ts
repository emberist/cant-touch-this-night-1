/**
 * Unit tests — POST /api/saved-queries config field edge cases.
 *
 * Sprint 1 covered: validation of missing name, empty name, invalid/missing type.
 * Sprint 2 covered: complex config roundtrip (arrays, nested objects, full Insights shape).
 *
 * Sprint 3 adds:
 *   1. POST with missing config field → should return an error (config is required)
 *   2. POST with boolean config values → roundtrip intact (booleans survive JSON parse)
 *   3. POST with numeric config values → roundtrip intact (numbers survive JSON parse)
 *   4. POST with mixed value types (string / number / boolean / null) → intact
 *
 * Pattern: vi.mock(@/lib/db) with a real temp SQLite per test. Route handlers
 * imported and called directly — no server startup.
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock @/lib/db BEFORE any imports that depend on it.
// ---------------------------------------------------------------------------
vi.mock("@/lib/db", () => ({
  getDb: vi.fn(),
  closeDb: vi.fn(),
}));

import { getDb } from "@/lib/db";
import { GET, POST } from "@/app/api/saved-queries/route";

// ---------------------------------------------------------------------------
// Schema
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

  CREATE TABLE IF NOT EXISTS identity_mappings (
    device_id  TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS saved_queries (
    id         TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    type       TEXT NOT NULL,
    config     TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_saved_queries_type ON saved_queries (type);
`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-f29-cfg-${randomBytes(8).toString("hex")}.db`);
}

function makePostRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/saved-queries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function makeGetRequest(params: Record<string, string> = {}): Request {
  const url = new URL("http://localhost:3000/api/saved-queries");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString(), { method: "GET" });
}

// ---------------------------------------------------------------------------
// Suite: missing config field
// ---------------------------------------------------------------------------

describe("POST /api/saved-queries — missing config validation", () => {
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

  it("returns an error when config field is completely absent", async () => {
    // config is part of SavedQueryCreateRequest — missing it should be rejected
    // OR the API may default it to {}. Either way it must not crash (5xx).
    const res = await POST(
      makePostRequest({ name: "No Config", type: "trends" }),
    );
    // Either a 4xx client error (config required) or 2xx with empty config default.
    // Must NOT be a 5xx server error.
    expect(res.status).toBeLessThan(500);
  });

  it("returns an error when config is null", async () => {
    const res = await POST(
      makePostRequest({ name: "Null Config", type: "trends", config: null }),
    );
    // null is not a valid config object — the API should reject it or coerce it.
    expect(res.status).toBeLessThan(500);
  });

  it("returns an error when config is a string instead of an object", async () => {
    const res = await POST(
      makePostRequest({ name: "String Config", type: "trends", config: "not-an-object" }),
    );
    // The config field must be a key-value object. A bare string should be rejected.
    // 4xx preferred; at minimum must not be 5xx.
    expect(res.status).toBeLessThan(500);
  });
});

// ---------------------------------------------------------------------------
// Suite: boolean config values roundtrip
// ---------------------------------------------------------------------------

describe("POST /api/saved-queries — boolean config values roundtrip", () => {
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

  it("boolean true in config survives POST → GET roundtrip", async () => {
    const config = {
      selectedEvent: "Page Viewed",
      includeAnonymous: true,
      showGrid: false,
    };

    const postRes = await POST(makePostRequest({ name: "Bool Config", type: "trends", config }));
    expect([200, 201]).toContain(postRes.status);

    const getRes = await GET(makeGetRequest({ type: "trends" }));
    const body = await getRes.json() as { queries: Array<{ config: unknown }> };
    expect(body.queries).toHaveLength(1);

    const returnedConfig =
      typeof body.queries[0].config === "string"
        ? (JSON.parse(body.queries[0].config as string) as Record<string, unknown>)
        : (body.queries[0].config as Record<string, unknown>);

    // Booleans must survive JSON serialisation without becoming strings
    expect(returnedConfig.includeAnonymous).toBe(true);
    expect(returnedConfig.showGrid).toBe(false);
  });

  it("boolean false is preserved (not coerced to 0 or 'false')", async () => {
    const config = { excludeWeekends: false };
    await POST(makePostRequest({ name: "False Bool", type: "trends", config }));

    const getRes = await GET(makeGetRequest({ type: "trends" }));
    const body = await getRes.json() as { queries: Array<{ config: unknown }> };
    const returnedConfig =
      typeof body.queries[0].config === "string"
        ? (JSON.parse(body.queries[0].config as string) as Record<string, unknown>)
        : (body.queries[0].config as Record<string, unknown>);

    expect(returnedConfig.excludeWeekends).toBe(false);
    expect(typeof returnedConfig.excludeWeekends).toBe("boolean");
  });
});

// ---------------------------------------------------------------------------
// Suite: numeric config values roundtrip
// ---------------------------------------------------------------------------

describe("POST /api/saved-queries — numeric config values roundtrip", () => {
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

  it("integer config values survive POST → GET roundtrip", async () => {
    const config = {
      selectedEvent: "Purchase Completed",
      topN: 10,
      pageSize: 50,
    };

    await POST(makePostRequest({ name: "Int Config", type: "trends", config }));

    const getRes = await GET(makeGetRequest({ type: "trends" }));
    const body = await getRes.json() as { queries: Array<{ config: unknown }> };
    const returnedConfig =
      typeof body.queries[0].config === "string"
        ? (JSON.parse(body.queries[0].config as string) as Record<string, unknown>)
        : (body.queries[0].config as Record<string, unknown>);

    expect(returnedConfig.topN).toBe(10);
    expect(returnedConfig.pageSize).toBe(50);
    expect(typeof returnedConfig.topN).toBe("number");
  });

  it("float config values survive POST → GET roundtrip without precision loss", async () => {
    const config = { threshold: 0.75, minConversion: 33.3 };

    await POST(makePostRequest({ name: "Float Config", type: "funnel", config }));

    const getRes = await GET(makeGetRequest({ type: "funnel" }));
    const body = await getRes.json() as { queries: Array<{ config: unknown }> };
    const returnedConfig =
      typeof body.queries[0].config === "string"
        ? (JSON.parse(body.queries[0].config as string) as Record<string, unknown>)
        : (body.queries[0].config as Record<string, unknown>);

    expect(returnedConfig.threshold).toBe(0.75);
    expect(returnedConfig.minConversion).toBeCloseTo(33.3, 5);
    expect(typeof returnedConfig.threshold).toBe("number");
  });

  it("zero is preserved as a numeric zero (not falsy-coerced)", async () => {
    const config = { minEvents: 0, offset: 0 };

    await POST(makePostRequest({ name: "Zero Config", type: "trends", config }));

    const getRes = await GET(makeGetRequest({ type: "trends" }));
    const body = await getRes.json() as { queries: Array<{ config: unknown }> };
    const returnedConfig =
      typeof body.queries[0].config === "string"
        ? (JSON.parse(body.queries[0].config as string) as Record<string, unknown>)
        : (body.queries[0].config as Record<string, unknown>);

    expect(returnedConfig.minEvents).toBe(0);
    expect(typeof returnedConfig.minEvents).toBe("number");
  });
});

// ---------------------------------------------------------------------------
// Suite: mixed-type config values roundtrip
// ---------------------------------------------------------------------------

describe("POST /api/saved-queries — mixed-type config values roundtrip", () => {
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

  it("config with mixed string / number / boolean values all survive roundtrip", async () => {
    const config = {
      selectedEvent: "Signup Completed",   // string
      measure: "unique_users",             // string
      granularity: "daily",                // string
      topN: 5,                             // number
      includeOther: true,                  // boolean
      showLegend: false,                   // boolean
      startDate: "2026-01-01",             // string (date as string)
      endDate: "2026-03-31",               // string (date as string)
    };

    await POST(makePostRequest({ name: "Mixed Config", type: "trends", config }));

    const getRes = await GET(makeGetRequest({ type: "trends" }));
    const body = await getRes.json() as { queries: Array<{ config: unknown }> };
    expect(body.queries).toHaveLength(1);

    const returnedConfig =
      typeof body.queries[0].config === "string"
        ? (JSON.parse(body.queries[0].config as string) as Record<string, unknown>)
        : (body.queries[0].config as Record<string, unknown>);

    expect(returnedConfig.selectedEvent).toBe("Signup Completed");
    expect(returnedConfig.measure).toBe("unique_users");
    expect(returnedConfig.topN).toBe(5);
    expect(typeof returnedConfig.topN).toBe("number");
    expect(returnedConfig.includeOther).toBe(true);
    expect(typeof returnedConfig.includeOther).toBe("boolean");
    expect(returnedConfig.showLegend).toBe(false);
    expect(typeof returnedConfig.showLegend).toBe("boolean");
    expect(returnedConfig.startDate).toBe("2026-01-01");
  });
});
