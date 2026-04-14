/**
 * Unit tests for DELETE /api/saved-queries/[id].
 *
 * Tests call the exported DELETE handler directly — no running server needed.
 * The @/lib/db module is mocked so getDb() returns a fresh isolated SQLite
 * database per test (same pattern as the other route tests).
 *
 * Next.js App Router dynamic route handlers receive params as
 * `{ params: Promise<{ id: string }> }` (Next.js 15+ convention).
 * Tests pass `{ params: Promise.resolve({ id }) }` accordingly.
 *
 * F29 sprint contract criteria covered:
 *   - File src/app/api/saved-queries/[id]/route.ts exists and exports DELETE
 *   - DELETE with an existing id returns success response
 *   - DELETE removes the row from the database
 *   - DELETE with a non-existent id returns 404
 *   - DELETE does not affect other rows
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
// This import will fail until the generator creates the file — expected.
import { DELETE } from "./route";

// ---------------------------------------------------------------------------
// Schema SQL — includes saved_queries table added in F29.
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
`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-test-${randomBytes(8).toString("hex")}.db`);
}

function makeDeleteRequest(id: string): Request {
  return new Request(`http://localhost:3000/api/saved-queries/${id}`, {
    method: "DELETE",
  });
}

/** Insert a saved_queries row directly. */
function insertSavedQuery(
  db: Database.Database,
  opts: { id: string; name: string; type: string },
): void {
  db.prepare(
    "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(opts.id, opts.name, opts.type, "{}", new Date().toISOString());
}

/** Count rows in saved_queries. */
function countSavedQueries(db: Database.Database): number {
  return (db.prepare("SELECT COUNT(*) as cnt FROM saved_queries").get() as { cnt: number }).cnt;
}

/** Check if a row with the given id exists. */
function rowExists(db: Database.Database, id: string): boolean {
  const row = db.prepare("SELECT id FROM saved_queries WHERE id = ?").get(id);
  return row !== undefined;
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("DELETE /api/saved-queries/[id]", () => {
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

  it("returns a success response for an existing saved query id", async () => {
    insertSavedQuery(db, { id: "sq-to-delete", name: "Delete Me", type: "trends" });

    const res = await DELETE(
      makeDeleteRequest("sq-to-delete"),
      { params: Promise.resolve({ id: "sq-to-delete" }) },
    );

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    // Response must indicate success (either { success: true } or a 200 with any truthy body)
    expect(body.success).toBe(true);
  });

  it("removes the row from the saved_queries table", async () => {
    insertSavedQuery(db, { id: "sq-remove", name: "Remove Me", type: "funnel" });
    expect(rowExists(db, "sq-remove")).toBe(true);

    await DELETE(
      makeDeleteRequest("sq-remove"),
      { params: Promise.resolve({ id: "sq-remove" }) },
    );

    expect(rowExists(db, "sq-remove")).toBe(false);
  });

  it("does not affect other rows when deleting a specific query", async () => {
    insertSavedQuery(db, { id: "sq-keep", name: "Keep Me", type: "trends" });
    insertSavedQuery(db, { id: "sq-gone", name: "Gone", type: "trends" });

    await DELETE(
      makeDeleteRequest("sq-gone"),
      { params: Promise.resolve({ id: "sq-gone" }) },
    );

    expect(rowExists(db, "sq-keep")).toBe(true);
    expect(rowExists(db, "sq-gone")).toBe(false);
    expect(countSavedQueries(db)).toBe(1);
  });

  // ── Not found ───────────────────────────────────────────────────────────────

  it("returns 404 when the id does not exist", async () => {
    const res = await DELETE(
      makeDeleteRequest("nonexistent-id"),
      { params: Promise.resolve({ id: "nonexistent-id" }) },
    );

    expect(res.status).toBe(404);
  });

  it("returns 404 with an error field when the id does not exist", async () => {
    const res = await DELETE(
      makeDeleteRequest("ghost-id"),
      { params: Promise.resolve({ id: "ghost-id" }) },
    );

    expect(res.status).toBe(404);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
  });

  it("does not modify the database when trying to delete a non-existent id", async () => {
    insertSavedQuery(db, { id: "sq-safe", name: "Safe", type: "trends" });

    await DELETE(
      makeDeleteRequest("ghost-id"),
      { params: Promise.resolve({ id: "ghost-id" }) },
    );

    // Existing row untouched
    expect(rowExists(db, "sq-safe")).toBe(true);
    expect(countSavedQueries(db)).toBe(1);
  });
});
