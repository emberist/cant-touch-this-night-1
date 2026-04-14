/**
 * F3 — Integration test: data persistence across connection close/reopen.
 *
 * Verifies that event rows and identity_mappings rows written to a SQLite
 * file survive a connection close and a subsequent fresh getDb() call —
 * the closest approximation to an application restart that is possible in
 * a unit/integration test.
 *
 * Sprint contract criterion covered:
 *   "Data persists across application restarts"
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { closeDb, getDb } from "@/lib/db";

function makeTempDbPath(): string {
  const dir = mkdtempSync(join(tmpdir(), "minipanel-f3-persist-"));
  return join(dir, "persist.db");
}

describe("F3 — data persistence across connection close/reopen", () => {
  let dbPath: string;

  beforeEach(() => {
    dbPath = makeTempDbPath();
  });

  afterEach(() => {
    closeDb(dbPath);
    try {
      rmSync(dbPath, { force: true });
    } catch {
      // ignore cleanup errors
    }
  });

  it("persists event rows after connection close and reopen", () => {
    // --- Simulate first application run: write data ---
    const db1 = getDb(dbPath);
    db1.prepare(
      `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      "persist-evt-001",
      "Page Viewed",
      "device-persist",
      null,
      JSON.stringify({ page: "/home" }),
      "2026-04-14T10:00:00.000Z"
    );

    // Close the connection — simulates process shutdown
    closeDb(dbPath);

    // --- Simulate second application run: reopen and read ---
    const db2 = getDb(dbPath);
    const row = db2
      .prepare("SELECT * FROM events WHERE id = ?")
      .get("persist-evt-001") as {
      id: string;
      event_name: string;
      device_id: string | null;
      properties: string;
      timestamp: string;
    } | undefined;

    expect(row).toBeDefined();
    expect(row?.id).toBe("persist-evt-001");
    expect(row?.event_name).toBe("Page Viewed");
    expect(row?.device_id).toBe("device-persist");
    expect(row?.timestamp).toBe("2026-04-14T10:00:00.000Z");
    const props = JSON.parse(row?.properties ?? "{}") as Record<string, unknown>;
    expect(props.page).toBe("/home");
  });

  it("persists identity_mapping rows after connection close and reopen", () => {
    // --- Simulate first application run ---
    const db1 = getDb(dbPath);
    db1.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
    ).run("device-persist-A", "user-persist-1", "2026-04-14T09:00:00.000Z");

    closeDb(dbPath);

    // --- Simulate second application run ---
    const db2 = getDb(dbPath);
    const row = db2
      .prepare("SELECT * FROM identity_mappings WHERE device_id = ?")
      .get("device-persist-A") as {
      device_id: string;
      user_id: string;
      created_at: string;
    } | undefined;

    expect(row).toBeDefined();
    expect(row?.device_id).toBe("device-persist-A");
    expect(row?.user_id).toBe("user-persist-1");
    expect(row?.created_at).toBe("2026-04-14T09:00:00.000Z");
  });

  it("preserves the uniqueness constraint on device_id after reopen", () => {
    // Write mapping before close
    const db1 = getDb(dbPath);
    db1.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
    ).run("device-persist-B", "user-persist-2", "2026-04-14T09:00:00.000Z");
    closeDb(dbPath);

    // After reopen, the constraint must still be enforced
    const db2 = getDb(dbPath);
    expect(() => {
      db2.prepare(
        "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
      ).run("device-persist-B", "user-persist-99", "2026-04-14T10:00:00.000Z");
    }).toThrow();

    // Original mapping is unchanged
    const row = db2
      .prepare("SELECT user_id FROM identity_mappings WHERE device_id = ?")
      .get("device-persist-B") as { user_id: string } | undefined;
    expect(row?.user_id).toBe("user-persist-2");
  });
});
