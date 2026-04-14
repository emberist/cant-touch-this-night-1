/**
 * Unit tests for GET /api/events/properties (src/app/api/events/properties/route.ts).
 *
 * Tests call the exported GET handler directly — no running server needed.
 * The @/lib/db module is mocked so getDb() returns a fresh isolated SQLite
 * database per test (same DB isolation pattern as the other route tests).
 *
 * F16 sprint contract criteria covered:
 *   - Missing eventName → 400 with error field
 *   - Empty eventName → 400 with error field
 *   - Response shape: top-level 'properties' array with key/type objects
 *   - Returns empty properties array when events have no properties
 *   - Returns empty properties array when no events exist for eventName
 *   - String property values classified as "string"
 *   - Integer numeric property values classified as "number"
 *   - Float numeric property values classified as "number"
 *   - Mixed-type property (some string, some number) classified as "string"
 *   - Only returns properties for the specified event name
 *   - Properties are sorted alphabetically by key
 *   - Distinct property keys (no duplicates) across multiple events
 *   - Each property entry has both 'key' and 'type' fields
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

function makeGetRequest(params: Record<string, string> = {}): Request {
  const url = new URL("http://localhost:3000/api/events/properties");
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
    properties?: Record<string, unknown>;
    timestamp?: string;
  },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    `evt-${++counter}`,
    opts.eventName,
    null,
    null,
    JSON.stringify(opts.properties ?? {}),
    opts.timestamp ?? "2026-04-10T12:00:00.000Z",
  );
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("GET /api/events/properties", () => {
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
  // Validation
  // -------------------------------------------------------------------------

  it("returns 400 when eventName query param is missing", async () => {
    const res = await GET(makeGetRequest());
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  it("returns 400 when eventName is an empty string", async () => {
    const res = await GET(makeGetRequest({ eventName: "" }));
    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBeDefined();
  });

  // -------------------------------------------------------------------------
  // Response shape
  // -------------------------------------------------------------------------

  it("returns 200 with a top-level 'properties' array", async () => {
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" } });
    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: unknown[] };
    expect(Array.isArray(body.properties)).toBe(true);
  });

  it("each property entry has both 'key' (string) and 'type' ('string' | 'number') fields", async () => {
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home", count: 3 } });
    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    for (const prop of body.properties) {
      expect(typeof prop.key).toBe("string");
      expect(prop.type === "string" || prop.type === "number").toBe(true);
    }
  });

  // -------------------------------------------------------------------------
  // Empty cases
  // -------------------------------------------------------------------------

  it("returns empty properties array when events have no properties", async () => {
    insertEvent(db, { eventName: "Page Viewed", properties: {} });
    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: unknown[] };
    expect(body.properties).toEqual([]);
  });

  it("returns empty properties array when no events exist for the given eventName", async () => {
    const res = await GET(makeGetRequest({ eventName: "Nonexistent Event" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: unknown[] };
    expect(body.properties).toEqual([]);
  });

  // -------------------------------------------------------------------------
  // Type detection — string
  // -------------------------------------------------------------------------

  it("classifies a string property as 'string'", async () => {
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" } });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/pricing" } });
    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    const pageProp = body.properties.find((p) => p.key === "page");
    expect(pageProp).toBeDefined();
    expect(pageProp?.type).toBe("string");
  });

  // -------------------------------------------------------------------------
  // Type detection — number
  // -------------------------------------------------------------------------

  it("classifies an integer numeric property as 'number'", async () => {
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 100 } });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 250 } });
    const res = await GET(makeGetRequest({ eventName: "Purchase Completed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    const amountProp = body.properties.find((p) => p.key === "amount");
    expect(amountProp).toBeDefined();
    expect(amountProp?.type).toBe("number");
  });

  it("classifies a float numeric property as 'number'", async () => {
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 9.99 } });
    insertEvent(db, { eventName: "Purchase Completed", properties: { amount: 14.50 } });
    const res = await GET(makeGetRequest({ eventName: "Purchase Completed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    const amountProp = body.properties.find((p) => p.key === "amount");
    expect(amountProp).toBeDefined();
    expect(amountProp?.type).toBe("number");
  });

  // -------------------------------------------------------------------------
  // Type detection — mixed
  // -------------------------------------------------------------------------

  it("classifies a mixed-type property (some string, some number values) as 'string'", async () => {
    // Some events store the property as a string, others as a number
    insertEvent(db, { eventName: "Feature Used", properties: { value: "100" } });
    insertEvent(db, { eventName: "Feature Used", properties: { value: 200 } });
    const res = await GET(makeGetRequest({ eventName: "Feature Used" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    const valueProp = body.properties.find((p) => p.key === "value");
    expect(valueProp).toBeDefined();
    expect(valueProp?.type).toBe("string");
  });

  // -------------------------------------------------------------------------
  // Isolation: only returns properties for the requested event name
  // -------------------------------------------------------------------------

  it("returns only properties belonging to the specified event name", async () => {
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" } });
    insertEvent(db, { eventName: "Button Clicked", properties: { button: "Sign Up", amount: 0 } });

    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    const keys = body.properties.map((p) => p.key);
    expect(keys).toContain("page");
    expect(keys).not.toContain("button");
    expect(keys).not.toContain("amount");
  });

  // -------------------------------------------------------------------------
  // Sorting
  // -------------------------------------------------------------------------

  it("returns properties sorted alphabetically by key", async () => {
    insertEvent(db, {
      eventName: "Purchase Completed",
      properties: { plan: "pro", amount: 99, duration: 30 },
    });
    const res = await GET(makeGetRequest({ eventName: "Purchase Completed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    const keys = body.properties.map((p) => p.key);
    expect(keys).toEqual([...keys].sort());
  });

  // -------------------------------------------------------------------------
  // Deduplication
  // -------------------------------------------------------------------------

  it("returns distinct property keys (no duplicates) across multiple events", async () => {
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/home" } });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/pricing" } });
    insertEvent(db, { eventName: "Page Viewed", properties: { page: "/docs" } });
    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    expect(res.status).toBe(200);
    const body = await res.json() as { properties: Array<{ key: string; type: string }> };
    const keys = body.properties.map((p) => p.key);
    const uniqueKeys = [...new Set(keys)];
    expect(keys.length).toBe(uniqueKeys.length);
  });
});
