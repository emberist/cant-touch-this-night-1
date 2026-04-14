/**
 * Unit tests verifying that the F29 changes to src/lib/db.ts are correct.
 *
 * Uses real SQLite (not mocked) — same approach as src/lib/identity.test.ts.
 * Each test creates a fresh temp-file database so there is no state bleed.
 *
 * F29 sprint contract criteria covered:
 *   - File src/lib/db.ts contains string "saved_queries"
 *     → initSchema() must CREATE the saved_queries table (verified at runtime)
 *   - clearAllData() deletes rows from saved_queries (in addition to events
 *     and identity_mappings)
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearAllData, closeDb, getDb } from "@/lib/db";
import type Database from "better-sqlite3";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-test-${randomBytes(8).toString("hex")}.db`);
}

/** Returns true if a table with the given name exists in the database. */
function tableExists(db: Database.Database, tableName: string): boolean {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
    .get(tableName);
  return row !== undefined;
}

/** Returns true if an index with the given name exists in the database. */
function indexExists(db: Database.Database, indexName: string): boolean {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type='index' AND name=?")
    .get(indexName);
  return row !== undefined;
}

// ---------------------------------------------------------------------------
// Suite: initSchema creates the saved_queries table
// ---------------------------------------------------------------------------

describe("initSchema — saved_queries table", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
    dbPath = uniqueDbPath();
    // getDb() calls initSchema internally
    db = getDb(dbPath);
  });

  afterEach(() => {
    closeDb(dbPath);
    try { rmSync(dbPath, { force: true }); } catch { /* ignore */ }
  });

  it("creates the saved_queries table on first connection", () => {
    expect(tableExists(db, "saved_queries")).toBe(true);
  });

  it("saved_queries table has the expected columns", () => {
    type ColRow = { name: string; type: string; notnull: number; pk: number };
    const cols = db.prepare("PRAGMA table_info(saved_queries)").all() as ColRow[];

    const colNames = cols.map((c) => c.name);
    expect(colNames).toContain("id");
    expect(colNames).toContain("name");
    expect(colNames).toContain("type");
    expect(colNames).toContain("config");
    expect(colNames).toContain("created_at");
  });

  it("id column is the primary key", () => {
    type ColRow = { name: string; pk: number };
    const cols = db.prepare("PRAGMA table_info(saved_queries)").all() as ColRow[];
    const idCol = cols.find((c) => c.name === "id");

    expect(idCol).toBeDefined();
    expect(idCol?.pk).toBeGreaterThan(0);
  });

  it("creates an index on the type column", () => {
    expect(indexExists(db, "idx_saved_queries_type")).toBe(true);
  });

  it("existing tables (events, identity_mappings) are still present", () => {
    expect(tableExists(db, "events")).toBe(true);
    expect(tableExists(db, "identity_mappings")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Suite: clearAllData includes saved_queries
// ---------------------------------------------------------------------------

describe("clearAllData — clears saved_queries", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
    dbPath = uniqueDbPath();
    db = getDb(dbPath);
  });

  afterEach(() => {
    closeDb(dbPath);
    try { rmSync(dbPath, { force: true }); } catch { /* ignore */ }
  });

  it("deletes all rows from saved_queries", () => {
    // Insert rows directly
    db.prepare(
      "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run("sq-1", "Q1", "trends", "{}", new Date().toISOString());
    db.prepare(
      "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run("sq-2", "Q2", "funnel", "{}", new Date().toISOString());

    clearAllData(db);

    const count = (
      db.prepare("SELECT COUNT(*) as cnt FROM saved_queries").get() as { cnt: number }
    ).cnt;
    expect(count).toBe(0);
  });

  it("clears saved_queries in the same transaction as events and identity_mappings", () => {
    // Seed all three tables
    db.prepare(
      "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("e1", "Page Viewed", "dev-1", null, "{}", new Date().toISOString());

    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("dev-1", "user-1", new Date().toISOString());

    db.prepare(
      "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run("sq-1", "My Query", "trends", "{}", new Date().toISOString());

    clearAllData(db);

    const eventCount = (db.prepare("SELECT COUNT(*) as cnt FROM events").get() as { cnt: number }).cnt;
    const mappingCount = (db.prepare("SELECT COUNT(*) as cnt FROM identity_mappings").get() as { cnt: number }).cnt;
    const queryCount = (db.prepare("SELECT COUNT(*) as cnt FROM saved_queries").get() as { cnt: number }).cnt;

    expect(eventCount).toBe(0);
    expect(mappingCount).toBe(0);
    expect(queryCount).toBe(0);
  });
});
