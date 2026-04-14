/**
 * F7 — Automated identity resolution integration tests (Vitest).
 *
 * These tests verify the full identity resolution flow by calling
 * createMapping, resolveUserId, and getIdentityCluster directly with
 * an isolated SQLite DB — no HTTP, no server startup.
 *
 * Each test starts with a fresh temporary SQLite file for full isolation.
 *
 * Sprint contract criteria covered:
 *   - Retroactive attribution: anonymous events become attributed after createMapping
 *   - Multiple devices, same user: events from 2+ devices attributed to one user;
 *     identity cluster contains all devices
 *   - Conflicting mapping rejection: mapping to a different user returns conflict
 *     status, original mapping is preserved
 *   - Identity resolution on read path: resolveUserId returns mapped user for known
 *     device, null for unknown device, explicit user takes precedence
 *
 * Test runner: `pnpm test` or `pnpm vitest run tests/integration/f7-identity-resolution.test.ts`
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
  return join(tmpdir(), `minipanel-f7-${randomBytes(8).toString("hex")}.db`);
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

/** Count events with the given user_id. */
function countEventsByUserId(db: Database.Database, userId: string): number {
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM events WHERE user_id = ?")
    .get(userId) as { cnt: number };
  return row.cnt;
}

/** Query all events that currently have the given user_id. */
function eventsByUserId(
  db: Database.Database,
  userId: string,
): Array<{ id: string }> {
  return db
    .prepare("SELECT id FROM events WHERE user_id = ?")
    .all(userId) as Array<{ id: string }>;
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

describe("F7 — identity resolution integration tests", () => {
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
  // Test 1 — Retroactive attribution (full flow)
  // -------------------------------------------------------------------------
  it("retroactively attributes all prior anonymous events after createMapping, and resolves correctly on read", () => {
    // Insert 3 anonymous events for device-A (no user_id)
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "device-A" });
    insertEvent(db, { id: "e2", eventName: "Button Clicked", deviceId: "device-A" });
    insertEvent(db, { id: "e3", eventName: "Signup Started", deviceId: "device-A" });

    // Create the mapping — should retroactively attribute all 3 events
    const result = createMapping("device-A", "user-1", db);

    expect(result.status).toBe("created");
    expect((result as { status: "created"; retroactiveCount: number }).retroactiveCount).toBe(3);

    // All 3 prior anonymous events are now attributed to user-1
    const attributed = eventsByUserId(db, "user-1");
    expect(attributed).toHaveLength(3);
    const ids = attributed.map((r) => r.id).sort();
    expect(ids).toEqual(["e1", "e2", "e3"]);

    // Insert a new event with explicit user_id (not anonymous)
    insertEvent(db, { id: "e4", eventName: "Page Viewed", deviceId: "device-A", userId: "user-1" });

    // Total events for user-1 should now be 4
    const total = countEventsByUserId(db, "user-1");
    expect(total).toBe(4);

    // resolveUserId for the mapped device returns "user-1"
    const resolved = resolveUserId("device-A", null, db);
    expect(resolved).toBe("user-1");
  });

  // -------------------------------------------------------------------------
  // Test 2 — Multiple devices, same user
  // -------------------------------------------------------------------------
  it("attributes events from multiple devices to the same user and returns all devices in the identity cluster", () => {
    // Insert anonymous events for device-A and device-B
    insertEvent(db, { id: "a1", eventName: "Page Viewed", deviceId: "device-A" });
    insertEvent(db, { id: "a2", eventName: "Button Clicked", deviceId: "device-A" });
    insertEvent(db, { id: "b1", eventName: "Page Viewed", deviceId: "device-B" });
    insertEvent(db, { id: "b2", eventName: "Signup Started", deviceId: "device-B" });

    // Map both devices to the same user
    const resultA = createMapping("device-A", "user-Z", db);
    const resultB = createMapping("device-B", "user-Z", db);

    expect(resultA.status).toBe("created");
    expect(resultB.status).toBe("created");

    // All 4 events (2 from each device) should now be attributed to user-Z
    const attributed = eventsByUserId(db, "user-Z");
    expect(attributed).toHaveLength(4);
    const ids = attributed.map((r) => r.id).sort();
    expect(ids).toEqual(["a1", "a2", "b1", "b2"]);

    // The identity cluster for user-Z must contain both device-A and device-B
    const cluster = getIdentityCluster("user-Z", db);
    expect(cluster).toHaveLength(2);
    expect(cluster).toContain("device-A");
    expect(cluster).toContain("device-B");
  });

  // -------------------------------------------------------------------------
  // Test 3 — Conflicting mapping rejection
  // -------------------------------------------------------------------------
  it("rejects a conflicting mapping and preserves the original device→user association", () => {
    // Create initial mapping: device-X → user-Y
    const firstResult = createMapping("device-X", "user-Y", db);
    expect(firstResult.status).toBe("created");

    // Attempt to remap device-X to a different user
    const conflictResult = createMapping("device-X", "user-OTHER", db);
    expect(conflictResult.status).toBe("conflict");

    // Original mapping is still intact — device-X still maps to user-Y
    const mapping = getMapping(db, "device-X");
    expect(mapping).toBeDefined();
    expect(mapping?.user_id).toBe("user-Y");

    // Exactly one row in identity_mappings for device-X (no duplicate created)
    expect(mappingCount(db, "device-X")).toBe(1);
  });

  // -------------------------------------------------------------------------
  // Test 4 — Identity resolution on read path
  // -------------------------------------------------------------------------
  it("resolves identity correctly: mapped device → user, unmapped → null, explicit user takes precedence", () => {
    // Create mapping: device-M → user-N
    createMapping("device-M", "user-N", db);

    // Known mapped device resolves to the mapped user
    const resolvedMapped = resolveUserId("device-M", null, db);
    expect(resolvedMapped).toBe("user-N");

    // Unknown (unmapped) device resolves to null
    const resolvedUnknown = resolveUserId("device-UNKNOWN", null, db);
    expect(resolvedUnknown).toBeNull();

    // Explicit user identity takes precedence over the device mapping
    const resolvedExplicit = resolveUserId("device-M", "user-EXPLICIT", db);
    expect(resolvedExplicit).toBe("user-EXPLICIT");
  });
});
