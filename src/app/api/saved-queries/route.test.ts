/**
 * Unit tests for GET /api/saved-queries and POST /api/saved-queries.
 *
 * Tests call the exported GET and POST handlers directly — no running server
 * needed.  The @/lib/db module is mocked so getDb() returns a fresh isolated
 * SQLite database per test (same pattern as the other route tests).
 *
 * F29 sprint contract criteria covered:
 *   - File src/app/api/saved-queries/route.ts exists and exports GET and POST
 *   - POST valid request returns a response with an `id` field
 *   - POST persists the saved query to the database
 *   - POST missing name → 400 with error field
 *   - POST empty name → 400 with error field
 *   - POST invalid type → 400 with error field
 *   - POST missing type → 400 with error field
 *   - POST accepts "trends" and "funnel" as valid types
 *   - GET returns { queries: [] } shape when no queries exist
 *   - GET filters by ?type= query param (only returns matching type)
 *   - GET returns queries ordered by created_at DESC (newest first)
 *   - GET returns queries with id, name, type, config, createdAt fields
 *   - GET returns config as structured data (not raw JSON string)
 *   - Roundtrip: a POSTed query is retrievable via GET
 *
 * Type smoke tests (import-level):
 *   - SavedQueryCreateRequest and SavedQueryListResponse are exported from @/lib/types/api
 *   - SavedQuery and SavedQueryType are exported from @/lib/types/domain
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock @/lib/db BEFORE importing the route under test.
// vi.mock is hoisted by Vitest so this runs before any import statement.
// ---------------------------------------------------------------------------
vi.mock("@/lib/db", () => ({
  getDb: vi.fn(),
  closeDb: vi.fn(),
}));

import { getDb } from "@/lib/db";
// These imports will fail until the generator creates the files — expected.
import { GET, POST } from "./route";

// Type smoke-test imports — will fail to compile until the generator adds them.
// The runtime tests below further verify the shapes.
import type { SavedQueryCreateRequest, SavedQueryListResponse } from "@/lib/types/api";
import type { SavedQuery, SavedQueryType } from "@/lib/types/domain";

// ---------------------------------------------------------------------------
// Schema SQL — includes saved_queries table added in F29.
// Mirrors what initSchema will produce after the implementation.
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
  return join(tmpdir(), `minipanel-test-${randomBytes(8).toString("hex")}.db`);
}

function makeGetRequest(params: Record<string, string> = {}): Request {
  const url = new URL("http://localhost:3000/api/saved-queries");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new Request(url.toString(), { method: "GET" });
}

function makePostRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/saved-queries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Insert a saved_queries row directly (bypasses POST handler). */
function insertSavedQuery(
  db: Database.Database,
  opts: { id: string; name: string; type: string; config: unknown; createdAt: string },
): void {
  db.prepare(
    "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(opts.id, opts.name, opts.type, JSON.stringify(opts.config), opts.createdAt);
}

// ---------------------------------------------------------------------------
// Type smoke tests (runtime assertions that the exported types have the
// expected shape — these fail to compile if the types are missing/wrong)
// ---------------------------------------------------------------------------

describe("F29 type exports", () => {
  it("SavedQueryType accepts 'trends' and 'funnel'", () => {
    // This test exercises the TypeScript type at the value level.
    const t1: SavedQueryType = "trends";
    const t2: SavedQueryType = "funnel";
    expect(t1).toBe("trends");
    expect(t2).toBe("funnel");
  });

  it("SavedQuery interface has the expected fields", () => {
    const q: SavedQuery = {
      id: "sq-1",
      name: "My Query",
      type: "trends",
      config: { selectedEvent: "Page Viewed" },
      createdAt: "2026-04-01T00:00:00.000Z",
    };
    expect(q.id).toBe("sq-1");
    expect(q.type).toBe("trends");
    expect(typeof q.config).toBe("object");
  });

  it("SavedQueryCreateRequest interface has name, type, config", () => {
    const req: SavedQueryCreateRequest = {
      name: "My Funnel",
      type: "funnel",
      config: { steps: ["A", "B"] },
    };
    expect(req.name).toBe("My Funnel");
    expect(req.type).toBe("funnel");
  });

  it("SavedQueryListResponse interface wraps a queries array", () => {
    const resp: SavedQueryListResponse = {
      queries: [
        {
          id: "sq-1",
          name: "Test",
          type: "trends",
          config: {},
          createdAt: "2026-04-01T00:00:00.000Z",
        },
      ],
    };
    expect(Array.isArray(resp.queries)).toBe(true);
    expect(resp.queries[0].id).toBe("sq-1");
  });
});

// ---------------------------------------------------------------------------
// GET /api/saved-queries
// ---------------------------------------------------------------------------

describe("GET /api/saved-queries", () => {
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

  // ── Response shape ──────────────────────────────────────────────────────────

  it("returns 200 with a top-level 'queries' array when no saved queries exist", async () => {
    const res = await GET(makeGetRequest({ type: "trends" }));

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.queries)).toBe(true);
    expect((body.queries as unknown[]).length).toBe(0);
  });

  it("each returned query has id, name, type, config, and createdAt fields", async () => {
    insertSavedQuery(db, {
      id: "sq-fields",
      name: "Field Test",
      type: "funnel",
      config: { steps: ["X", "Y"] },
      createdAt: "2026-04-01T00:00:00.000Z",
    });

    const res = await GET(makeGetRequest({ type: "funnel" }));
    const body = await res.json() as { queries: Array<Record<string, unknown>> };

    expect(body.queries).toHaveLength(1);
    const q = body.queries[0];
    expect(typeof q.id).toBe("string");
    expect(q.name).toBe("Field Test");
    expect(q.type).toBe("funnel");
    // createdAt may be camelCase or snake_case depending on implementation
    expect(q.createdAt ?? q.created_at).toBeDefined();
    expect(q.config).toBeDefined();
  });

  it("config field is returned as a structured object (not a raw JSON string)", async () => {
    const configData = { steps: ["Signup Started", "Signup Completed"], startDate: "2026-01-01" };
    insertSavedQuery(db, {
      id: "sq-config",
      name: "Config Test",
      type: "funnel",
      config: configData,
      createdAt: "2026-04-01T00:00:00.000Z",
    });

    const res = await GET(makeGetRequest({ type: "funnel" }));
    const body = await res.json() as { queries: Array<{ config: unknown }> };

    const config = body.queries[0].config;
    // Must be a plain object, not a stringified JSON value
    expect(typeof config).toBe("object");
    expect(config).not.toBeNull();
    expect(typeof config).not.toBe("string");
  });

  // ── Type filtering ──────────────────────────────────────────────────────────

  it("returns only queries of the requested type when type=trends", async () => {
    insertSavedQuery(db, { id: "sq-t", name: "My Trend", type: "trends", config: {}, createdAt: "2026-04-01T00:00:00.000Z" });
    insertSavedQuery(db, { id: "sq-f", name: "My Funnel", type: "funnel", config: {}, createdAt: "2026-04-02T00:00:00.000Z" });

    const res = await GET(makeGetRequest({ type: "trends" }));
    const body = await res.json() as { queries: Array<{ type: string }> };

    expect(body.queries).toHaveLength(1);
    expect(body.queries[0].type).toBe("trends");
  });

  it("returns only queries of the requested type when type=funnel", async () => {
    insertSavedQuery(db, { id: "sq-t", name: "My Trend", type: "trends", config: {}, createdAt: "2026-04-01T00:00:00.000Z" });
    insertSavedQuery(db, { id: "sq-f1", name: "Funnel 1", type: "funnel", config: {}, createdAt: "2026-04-01T00:00:00.000Z" });
    insertSavedQuery(db, { id: "sq-f2", name: "Funnel 2", type: "funnel", config: {}, createdAt: "2026-04-02T00:00:00.000Z" });

    const res = await GET(makeGetRequest({ type: "funnel" }));
    const body = await res.json() as { queries: Array<{ type: string }> };

    expect(body.queries).toHaveLength(2);
    expect(body.queries.every((q) => q.type === "funnel")).toBe(true);
  });

  // ── Ordering ────────────────────────────────────────────────────────────────

  it("returns queries ordered by created_at DESC (newest first)", async () => {
    insertSavedQuery(db, { id: "sq-old", name: "Older Query", type: "trends", config: {}, createdAt: "2026-04-01T10:00:00.000Z" });
    insertSavedQuery(db, { id: "sq-new", name: "Newer Query", type: "trends", config: {}, createdAt: "2026-04-02T10:00:00.000Z" });
    insertSavedQuery(db, { id: "sq-mid", name: "Middle Query", type: "trends", config: {}, createdAt: "2026-04-01T20:00:00.000Z" });

    const res = await GET(makeGetRequest({ type: "trends" }));
    const body = await res.json() as { queries: Array<{ name: string }> };

    expect(body.queries).toHaveLength(3);
    expect(body.queries[0].name).toBe("Newer Query");   // Apr 2
    expect(body.queries[1].name).toBe("Middle Query");  // Apr 1 evening
    expect(body.queries[2].name).toBe("Older Query");   // Apr 1 morning
  });
});

// ---------------------------------------------------------------------------
// POST /api/saved-queries
// ---------------------------------------------------------------------------

describe("POST /api/saved-queries", () => {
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

  // ── Happy path ──────────────────────────────────────────────────────────────

  it("returns a success response containing an id string when given valid input", async () => {
    const res = await POST(makePostRequest({
      name: "My Trends Query",
      type: "trends",
      config: { selectedEvent: "Page Viewed", measure: "total_events" },
    }));

    expect([200, 201]).toContain(res.status);
    const body = await res.json() as Record<string, unknown>;
    expect(typeof body.id).toBe("string");
    expect((body.id as string).length).toBeGreaterThan(0);
  });

  it("persists the saved query to the saved_queries table", async () => {
    await POST(makePostRequest({
      name: "Persistent Query",
      type: "funnel",
      config: { steps: ["A", "B", "C"] },
    }));

    const row = db.prepare("SELECT * FROM saved_queries WHERE type = 'funnel'").get() as Record<string, unknown> | undefined;
    expect(row).toBeDefined();
    expect(row?.name).toBe("Persistent Query");
    expect(row?.type).toBe("funnel");
  });

  it("accepts 'trends' as a valid type", async () => {
    const res = await POST(makePostRequest({
      name: "Trends Query",
      type: "trends",
      config: {},
    }));

    expect([200, 201]).toContain(res.status);
    const body = await res.json() as { id: string };
    expect(typeof body.id).toBe("string");
  });

  it("accepts 'funnel' as a valid type", async () => {
    const res = await POST(makePostRequest({
      name: "Funnel Query",
      type: "funnel",
      config: { steps: ["A", "B"] },
    }));

    expect([200, 201]).toContain(res.status);
    const body = await res.json() as { id: string };
    expect(typeof body.id).toBe("string");
  });

  it("each POST creates a distinct id", async () => {
    const res1 = await POST(makePostRequest({ name: "Q1", type: "trends", config: {} }));
    const res2 = await POST(makePostRequest({ name: "Q2", type: "trends", config: {} }));

    const body1 = await res1.json() as { id: string };
    const body2 = await res2.json() as { id: string };

    expect(body1.id).not.toBe(body2.id);
  });

  it("the POSTed query is retrievable via GET", async () => {
    await POST(makePostRequest({
      name: "Roundtrip Query",
      type: "trends",
      config: { selectedEvent: "Signup Completed" },
    }));

    const getRes = await GET(makeGetRequest({ type: "trends" }));
    const body = await getRes.json() as { queries: Array<{ name: string }> };

    expect(body.queries.some((q) => q.name === "Roundtrip Query")).toBe(true);
  });

  // ── Validation errors ───────────────────────────────────────────────────────

  it("returns 400 when name is missing", async () => {
    const res = await POST(makePostRequest({ type: "trends", config: {} }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect(body.error.length).toBeGreaterThan(0);
  });

  it("returns 400 when name is an empty string", async () => {
    const res = await POST(makePostRequest({ name: "", type: "trends", config: {} }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
  });

  it("returns 400 when type is an invalid value", async () => {
    const res = await POST(makePostRequest({ name: "Bad Type", type: "invalid-type", config: {} }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
  });

  it("returns 400 when type is missing", async () => {
    const res = await POST(makePostRequest({ name: "Missing Type", config: {} }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
  });

  it("does not persist anything to the database when validation fails", async () => {
    await POST(makePostRequest({ name: "", type: "trends", config: {} }));

    const count = (db.prepare("SELECT COUNT(*) as cnt FROM saved_queries").get() as { cnt: number }).cnt;
    expect(count).toBe(0);
  });
});
