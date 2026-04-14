/**
 * Unit tests for the identity resolution engine (src/lib/identity.ts).
 *
 * Each test uses a fresh SQLite file in the OS temp directory so that the
 * getDb() singleton map never collides between tests.  resolve(':memory:')
 * maps to the same absolute path for every call in the same process, so we
 * use unique on-disk paths and clean them up in afterEach.
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db";
import {
  createMapping,
  getIdentityCluster,
  resolveUserId,
} from "@/lib/identity";
import type Database from "better-sqlite3";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-test-${randomBytes(8).toString("hex")}.db`);
}

/** Insert a raw event row directly into the DB for test setup. */
function insertEvent(
  db: Database.Database,
  opts: {
    id: string;
    eventName: string;
    deviceId?: string | null;
    userId?: string | null;
    timestamp?: string;
  },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    opts.id,
    opts.eventName,
    opts.deviceId ?? null,
    opts.userId ?? null,
    "{}",
    opts.timestamp ?? new Date().toISOString(),
  );
}

/** Query all events that currently have the given user_id. */
function eventsByUserId(
  db: Database.Database,
  userId: string,
): Array<{ id: string; user_id: string | null }> {
  return db
    .prepare("SELECT id, user_id FROM events WHERE user_id = ?")
    .all(userId) as Array<{ id: string; user_id: string | null }>;
}

/** Query the mapping row for a device. */
function getMapping(
  db: Database.Database,
  deviceId: string,
): { device_id: string; user_id: string } | undefined {
  return db
    .prepare(
      "SELECT device_id, user_id FROM identity_mappings WHERE device_id = ?",
    )
    .get(deviceId) as { device_id: string; user_id: string } | undefined;
}

/** Count all rows in identity_mappings for a given device_id. */
function mappingCount(db: Database.Database, deviceId: string): number {
  const row = db
    .prepare(
      "SELECT COUNT(*) as cnt FROM identity_mappings WHERE device_id = ?",
    )
    .get(deviceId) as { cnt: number };
  return row.cnt;
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe("identity resolution engine", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
    dbPath = uniqueDbPath();
    db = getDb(dbPath);
  });

  afterEach(() => {
    closeDb(dbPath);
    try {
      rmSync(dbPath, { force: true });
    } catch {
      // ignore cleanup errors
    }
  });

  // -------------------------------------------------------------------------
  // 1. Create a new mapping
  // -------------------------------------------------------------------------
  it("creates a new device→user mapping and persists it", () => {
    const result = createMapping("device-A", "user-1", db);

    expect(result.status).toBe("created");

    const row = getMapping(db, "device-A");
    expect(row).toBeDefined();
    expect(row?.user_id).toBe("user-1");
  });

  // -------------------------------------------------------------------------
  // 2. Retroactive attribution
  // -------------------------------------------------------------------------
  it("retroactively attributes prior anonymous events to the mapped user", () => {
    // Insert 3 anonymous events for device-A (no user_id)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "device-A" });
    insertEvent(db, { id: "e2", eventName: "Button Clicked", deviceId: "device-A" });
    insertEvent(db, { id: "e3", eventName: "Page Viewed", deviceId: "device-A" });

    const result = createMapping("device-A", "user-1", db);

    expect(result.status).toBe("created");
    // The result should report that 3 events were retroactively updated
    expect((result as { status: "created"; retroactiveCount: number }).retroactiveCount).toBe(3);

    // All 3 events now carry user-1
    const attributed = eventsByUserId(db, "user-1");
    expect(attributed).toHaveLength(3);
    const ids = attributed.map((r) => r.id).sort();
    expect(ids).toEqual(["e1", "e2", "e3"]);
  });

  // -------------------------------------------------------------------------
  // 2b. Retroactive attribution does NOT overwrite events that already have
  //     a user_id (they are not anonymous)
  // -------------------------------------------------------------------------
  it("does not overwrite events that already have a user_id during retroactive attribution", () => {
    // One anonymous event, one already-identified event (different user)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "device-A", userId: null });
    insertEvent(db, {
      id: "e2",
      eventName: "Page Viewed",
      deviceId: "device-A",
      userId: "user-existing",
    });

    createMapping("device-A", "user-1", db);

    // e1 should now have user-1
    const e1 = db.prepare("SELECT user_id FROM events WHERE id = ?").get("e1") as {
      user_id: string;
    };
    expect(e1.user_id).toBe("user-1");

    // e2 should still have user-existing (not overwritten)
    const e2 = db.prepare("SELECT user_id FROM events WHERE id = ?").get("e2") as {
      user_id: string;
    };
    expect(e2.user_id).toBe("user-existing");
  });

  // -------------------------------------------------------------------------
  // 3. Idempotent re-mapping (same device, same user)
  // -------------------------------------------------------------------------
  it("treats re-mapping the same device to the same user as a no-op", () => {
    createMapping("device-A", "user-1", db);

    // Second call — identical mapping
    const result = createMapping("device-A", "user-1", db);

    expect(result.status).toBe("noop");

    // Still exactly one mapping row for this device
    expect(mappingCount(db, "device-A")).toBe(1);
  });

  // -------------------------------------------------------------------------
  // 4. Conflicting mapping rejected
  // -------------------------------------------------------------------------
  it("rejects an attempt to map a device to a different user", () => {
    createMapping("device-A", "user-1", db);

    // Attempt to re-map to a different user
    const result = createMapping("device-A", "user-2", db);

    expect(result.status).toBe("conflict");

    // Original mapping still intact
    const row = getMapping(db, "device-A");
    expect(row?.user_id).toBe("user-1");

    // Still exactly one row — no duplicate was created
    expect(mappingCount(db, "device-A")).toBe(1);
  });

  // -------------------------------------------------------------------------
  // 5. resolveUserId — mapped device returns the mapped user
  // -------------------------------------------------------------------------
  it("resolves the user identity for a mapped device", () => {
    createMapping("device-A", "user-1", db);

    const resolved = resolveUserId("device-A", null, db);

    expect(resolved).toBe("user-1");
  });

  // -------------------------------------------------------------------------
  // 6. resolveUserId — unmapped device returns null
  // -------------------------------------------------------------------------
  it("returns null when resolving an unmapped device identity", () => {
    const resolved = resolveUserId("device-unknown", null, db);

    expect(resolved).toBeNull();
  });

  // -------------------------------------------------------------------------
  // 7. resolveUserId — explicit user identity takes precedence
  // -------------------------------------------------------------------------
  it("returns the explicit user identity even when the device is mapped to a different user", () => {
    createMapping("device-A", "user-1", db);

    // An explicit userId should win regardless of what device maps to
    const resolved = resolveUserId("device-A", "user-explicit", db);

    expect(resolved).toBe("user-explicit");
  });

  it("returns the explicit user identity when there is no device mapping", () => {
    const resolved = resolveUserId(null, "user-explicit", db);

    expect(resolved).toBe("user-explicit");
  });

  it("returns null when both deviceId and userId are null", () => {
    const resolved = resolveUserId(null, null, db);

    expect(resolved).toBeNull();
  });

  // -------------------------------------------------------------------------
  // 8. Multiple devices map to the same user
  // -------------------------------------------------------------------------
  it("returns all device identities in the identity cluster for a user with multiple devices", () => {
    createMapping("device-A", "user-1", db);
    createMapping("device-B", "user-1", db);

    const cluster = getIdentityCluster("user-1", db);

    expect(cluster).toHaveLength(2);
    expect(cluster).toContain("device-A");
    expect(cluster).toContain("device-B");
  });

  // -------------------------------------------------------------------------
  // 9. Identity cluster for an unknown user returns empty array
  // -------------------------------------------------------------------------
  it("returns an empty array for a user with no mapped devices", () => {
    const cluster = getIdentityCluster("user-unknown", db);

    expect(cluster).toEqual([]);
  });

  // -------------------------------------------------------------------------
  // Bonus: retroactive attribution only affects the specific device
  // -------------------------------------------------------------------------
  it("does not attribute events from other devices during retroactive attribution", () => {
    insertEvent(db, { id: "eA", eventName: "Page Viewed", deviceId: "device-A" });
    insertEvent(db, { id: "eB", eventName: "Page Viewed", deviceId: "device-B" });

    createMapping("device-A", "user-1", db);

    // device-B event must still be anonymous (user_id = null)
    const eB = db.prepare("SELECT user_id FROM events WHERE id = ?").get("eB") as {
      user_id: string | null;
    };
    expect(eB.user_id).toBeNull();

    // only device-A event attributed
    const attributed = eventsByUserId(db, "user-1");
    expect(attributed).toHaveLength(1);
    expect(attributed[0].id).toBe("eA");
  });

  // -------------------------------------------------------------------------
  // F5-1. Single-device cluster returns a 1-element array
  // -------------------------------------------------------------------------
  it("returns a 1-element array when exactly one device is mapped to the user", () => {
    createMapping("device-A", "user-1", db);

    const cluster = getIdentityCluster("user-1", db);

    expect(cluster).toHaveLength(1);
    expect(cluster).toContain("device-A");
  });

  // -------------------------------------------------------------------------
  // F5-2. Cluster isolation — user-1 cluster excludes devices mapped to user-2
  // -------------------------------------------------------------------------
  it("excludes devices mapped to other users from the identity cluster", () => {
    createMapping("device-A", "user-1", db);
    createMapping("device-B", "user-2", db);

    const clusterUser1 = getIdentityCluster("user-1", db);
    expect(clusterUser1).toHaveLength(1);
    expect(clusterUser1).toContain("device-A");
    expect(clusterUser1).not.toContain("device-B");

    const clusterUser2 = getIdentityCluster("user-2", db);
    expect(clusterUser2).toHaveLength(1);
    expect(clusterUser2).toContain("device-B");
    expect(clusterUser2).not.toContain("device-A");
  });
});
