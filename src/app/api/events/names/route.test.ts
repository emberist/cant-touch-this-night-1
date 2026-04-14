/**
 * Unit tests for GET /api/events/names (src/app/api/events/names/route.ts).
 *
 * Tests call the exported GET handler directly — no running server needed.
 * The @/lib/db module is mocked so getDb() returns a fresh isolated SQLite
 * database per test, using the same DB isolation pattern as the other route
 * tests in this codebase.
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock @/lib/db BEFORE importing the route under test.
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

/** Insert a minimal event row for test setup. */
function insertEvent(
  db: Database.Database,
  opts: { id: string; eventName: string; deviceId?: string },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, NULL, '{}', ?)`,
  ).run(opts.id, opts.eventName, opts.deviceId ?? null, new Date().toISOString());
}

/** Build a plain GET request for the names endpoint. */
function makeGetRequest(): Request {
  return new Request("http://localhost:3000/api/events/names", { method: "GET" });
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("GET /api/events/names", () => {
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

  // -------------------------------------------------------------------------
  // 1. Returns empty array when no events exist
  // -------------------------------------------------------------------------
  it("returns an empty names array when no events exist in the database", async () => {
    const res = await GET(makeGetRequest());

    expect(res.status).toBe(200);
    const body = await res.json() as { names: string[] };
    expect(Array.isArray(body.names)).toBe(true);
    expect(body.names).toHaveLength(0);
  });

  // -------------------------------------------------------------------------
  // 2. Returns distinct event names in alphabetical order
  // -------------------------------------------------------------------------
  it("returns distinct event names sorted alphabetically", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed" });
    insertEvent(db, { id: "e2", eventName: "Button Clicked" });
    insertEvent(db, { id: "e3", eventName: "Signup Completed" });
    insertEvent(db, { id: "e4", eventName: "Page Viewed" }); // duplicate — must be deduplicated

    const res = await GET(makeGetRequest());
    const body = await res.json() as { names: string[] };

    expect(body.names).toHaveLength(3);
    // Alphabetical order: Button Clicked < Page Viewed < Signup Completed
    expect(body.names).toEqual(["Button Clicked", "Page Viewed", "Signup Completed"]);
  });

  // -------------------------------------------------------------------------
  // 3. Duplicates are collapsed — only distinct names returned
  // -------------------------------------------------------------------------
  it("deduplicates event names so each name appears only once", async () => {
    // Insert the same event name 5 times
    for (let i = 1; i <= 5; i++) {
      insertEvent(db, { id: `e${i}`, eventName: "Page Viewed" });
    }

    const res = await GET(makeGetRequest());
    const body = await res.json() as { names: string[] };

    expect(body.names).toHaveLength(1);
    expect(body.names[0]).toBe("Page Viewed");
  });

  // -------------------------------------------------------------------------
  // 4. Response shape contains a 'names' key that is an array of strings
  // -------------------------------------------------------------------------
  it("response body has a 'names' key containing an array of strings", async () => {
    insertEvent(db, { id: "e1", eventName: "Purchase Completed" });

    const res = await GET(makeGetRequest());
    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;

    expect(Object.prototype.hasOwnProperty.call(body, "names")).toBe(true);
    expect(Array.isArray(body.names)).toBe(true);
    expect(typeof (body.names as string[])[0]).toBe("string");
  });

  // -------------------------------------------------------------------------
  // 5. Single event type produces a single-element names array
  // -------------------------------------------------------------------------
  it("returns a single-element array when only one distinct event name exists", async () => {
    insertEvent(db, { id: "e1", eventName: "Feature Used", deviceId: "dev-1" });
    insertEvent(db, { id: "e2", eventName: "Feature Used", deviceId: "dev-2" });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { names: string[] };

    expect(body.names).toEqual(["Feature Used"]);
  });
});
