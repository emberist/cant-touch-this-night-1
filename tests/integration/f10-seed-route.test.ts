/**
 * F10 — Integration tests for POST /api/seed route handler.
 *
 * Covers the "Integration gaps" criteria from features/F10-tests-1.md:
 *   - src/app/api/seed/route.ts exists and exports POST
 *   - POST /api/seed returns 200 with { success: true, eventCount, userCount, mappingCount }
 *   - Idempotency: calling POST /api/seed twice produces the same counts (replace, not append)
 *
 * Pattern: mock @/lib/db so the route + seed module get an isolated temp DB.
 * The route handler is imported directly — no server startup required.
 */

import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock @/lib/db BEFORE importing the route under test.
// vi.mock is hoisted so it runs before any import statement.
// ---------------------------------------------------------------------------
vi.mock("@/lib/db", () => ({
  getDb: vi.fn(),
  closeDb: vi.fn(),
  clearAllData: vi.fn((db: Database.Database) => {
    // Re-implement clearAllData so the seed generator can clear the test DB.
    const doDelete = db.transaction(() => {
      db.prepare("DELETE FROM events").run();
      db.prepare("DELETE FROM identity_mappings").run();
    });
    doDelete();
  }),
}));

import { getDb } from "@/lib/db";
import { POST } from "@/app/api/seed/route";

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
  return join(tmpdir(), `minipanel-f10-${randomBytes(8).toString("hex")}.db`);
}

function makePostRequest(): Request {
  return new Request("http://localhost:3000/api/seed", { method: "POST" });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("POST /api/seed — route handler", () => {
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
  // Sprint contract: route file exists and exports POST
  // -------------------------------------------------------------------------
  it("exports a POST function (route exists and handler is callable)", () => {
    expect(typeof POST).toBe("function");
  });

  // -------------------------------------------------------------------------
  // Sprint contract: HTTP check — returns 200 with success: true
  // -------------------------------------------------------------------------
  it("returns HTTP 200 with { success: true } in the response body", async () => {
    const res = await POST(makePostRequest());

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(body.success).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Sprint contract: response body includes eventCount, userCount, mappingCount
  // -------------------------------------------------------------------------
  it("returns eventCount ≥ 10000 in the response body", async () => {
    const res = await POST(makePostRequest());
    const body = await res.json() as { eventCount: number };
    expect(body.eventCount).toBeGreaterThanOrEqual(10000);
  });

  it("returns userCount ≥ 50 in the response body", async () => {
    const res = await POST(makePostRequest());
    const body = await res.json() as { userCount: number };
    expect(body.userCount).toBeGreaterThanOrEqual(50);
  });

  it("returns mappingCount ≥ 35 in the response body", async () => {
    const res = await POST(makePostRequest());
    const body = await res.json() as { mappingCount: number };
    expect(body.mappingCount).toBeGreaterThanOrEqual(35);
  });

  // -------------------------------------------------------------------------
  // Sprint contract: HTTP-layer idempotency — two calls produce the same counts
  // -------------------------------------------------------------------------
  it("calling POST /api/seed twice produces the same eventCount (idempotent replace, not append)", async () => {
    const res1 = await POST(makePostRequest());
    const body1 = await res1.json() as { eventCount: number };

    const res2 = await POST(makePostRequest());
    const body2 = await res2.json() as { eventCount: number };

    expect(body2.eventCount).toBe(body1.eventCount);
  });

  it("calling POST /api/seed twice produces the same userCount", async () => {
    const res1 = await POST(makePostRequest());
    const body1 = await res1.json() as { userCount: number };

    const res2 = await POST(makePostRequest());
    const body2 = await res2.json() as { userCount: number };

    expect(body2.userCount).toBe(body1.userCount);
  });

  it("calling POST /api/seed twice produces the same mappingCount", async () => {
    const res1 = await POST(makePostRequest());
    const body1 = await res1.json() as { mappingCount: number };

    const res2 = await POST(makePostRequest());
    const body2 = await res2.json() as { mappingCount: number };

    expect(body2.mappingCount).toBe(body1.mappingCount);
  });
});
