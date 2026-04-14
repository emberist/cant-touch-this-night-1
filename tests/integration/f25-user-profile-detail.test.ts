/**
 * F25 — Integration tests for GET /api/users/[userId] profile detail endpoint.
 *
 * Sprint contract criteria (features/F25-plan.md):
 *   - Profile detail returns the identity cluster (userId + all linked deviceIds)
 *   - Profile includes first seen and last seen timestamps
 *   - Profile includes all events from all linked devices in chronological order
 *   - Anonymous events merged via identity resolution are included
 *   - Event pagination works for users with many events
 *
 * These tests add edge-case and depth coverage beyond F24's profile detail tests:
 *   - 3-device cluster (F24 only tests 2)
 *   - Exact firstSeen / lastSeen values (not just date substring)
 *   - Chronological ordering with out-of-order inserts across multiple devices
 *   - Pre-mapping anonymous events included via identity resolution
 *   - Pagination with 10 events: limit=3 returns 3, eventsTotal=10
 *   - Offset pagination returns a non-overlapping page
 *   - String and numeric properties round-trip through JSON serialisation
 *   - resolvedUserId computed from device mapping for anonymous events
 *   - Empty deviceIds array when user has only direct (userId-bearing) events
 *
 * Pattern: vi.mock('@/lib/db') → inject isolated temp DB → call exported GET
 * handler directly — no server startup required.
 */

import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  getDb: vi.fn(),
  closeDb: vi.fn(),
}));

import { getDb } from "@/lib/db";
import { GET as getUserProfile } from "@/app/api/users/[userId]/route";
import type { UserProfileDetail } from "@/lib/types";

// ---------------------------------------------------------------------------
// Schema — mirrors the production schema from src/lib/db.ts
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
  return join(tmpdir(), `minipanel-f25-${randomBytes(8).toString("hex")}.db`);
}

let counter = 0;

function insertEvent(
  db: Database.Database,
  opts: {
    id?: string;
    eventName: string;
    deviceId?: string | null;
    userId?: string | null;
    timestamp: string;
    properties?: Record<string, unknown>;
  },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    opts.id ?? `evt-f25-${++counter}`,
    opts.eventName,
    opts.deviceId ?? null,
    opts.userId ?? null,
    JSON.stringify(opts.properties ?? {}),
    opts.timestamp,
  );
}

function insertMapping(db: Database.Database, deviceId: string, userId: string): void {
  db.prepare(
    "INSERT OR IGNORE INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
  ).run(deviceId, userId, new Date().toISOString());
}

function makeProfileRequest(userId: string, params?: { limit?: number; offset?: number }): Request {
  const url = new URL(`http://localhost:3000/api/users/${encodeURIComponent(userId)}`);
  if (params?.limit !== undefined) url.searchParams.set("limit", String(params.limit));
  if (params?.offset !== undefined) url.searchParams.set("offset", String(params.offset));
  return new Request(url.toString(), { method: "GET" });
}

function makeProfileParams(userId: string): { params: Promise<{ userId: string }> } {
  return { params: Promise.resolve({ userId }) };
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe("F25 — GET /api/users/[userId] profile detail", () => {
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
  // 1. Identity cluster returned — 3 devices linked to one user
  // -------------------------------------------------------------------------

  it("returns deviceIds containing all 3 linked device identities in the identity cluster", async () => {
    insertMapping(db, "dev-x1", "user-cluster-3");
    insertMapping(db, "dev-x2", "user-cluster-3");
    insertMapping(db, "dev-x3", "user-cluster-3");

    insertEvent(db, {
      eventName: "Page Viewed",
      deviceId: "dev-x1",
      userId: "user-cluster-3",
      timestamp: "2026-04-01T10:00:00.000Z",
    });

    const res = await getUserProfile(
      makeProfileRequest("user-cluster-3"),
      makeProfileParams("user-cluster-3"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    expect(body.userId).toBe("user-cluster-3");
    expect(Array.isArray(body.deviceIds)).toBe(true);
    expect(body.deviceIds).toContain("dev-x1");
    expect(body.deviceIds).toContain("dev-x2");
    expect(body.deviceIds).toContain("dev-x3");
    expect(body.deviceIds.length).toBe(3);
  });

  // -------------------------------------------------------------------------
  // 2. firstSeen and lastSeen match the exact min/max event timestamps
  // -------------------------------------------------------------------------

  it("firstSeen equals the earliest event timestamp and lastSeen equals the latest", async () => {
    const earliest = "2026-01-10T08:00:00.000Z";
    const middle   = "2026-02-15T12:00:00.000Z";
    const latest   = "2026-04-01T20:30:00.000Z";

    insertEvent(db, { eventName: "Middle Event", userId: "user-ts", timestamp: middle });
    insertEvent(db, { eventName: "Earliest Event", userId: "user-ts", timestamp: earliest });
    insertEvent(db, { eventName: "Latest Event",   userId: "user-ts", timestamp: latest });

    const res = await getUserProfile(
      makeProfileRequest("user-ts"),
      makeProfileParams("user-ts"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    expect(body.firstSeen).toBe(earliest);
    expect(body.lastSeen).toBe(latest);
  });

  // -------------------------------------------------------------------------
  // 3. Chronological event ordering (oldest first) across multiple devices
  // -------------------------------------------------------------------------

  it("returns events sorted chronologically (ASC) even when inserted out of order from different devices", async () => {
    insertMapping(db, "dev-ord-a", "user-order");
    insertMapping(db, "dev-ord-b", "user-order");

    // Insert deliberately out of order
    insertEvent(db, { eventName: "Third", deviceId: "dev-ord-b", userId: "user-order", timestamp: "2026-04-03T10:00:00.000Z" });
    insertEvent(db, { eventName: "First", deviceId: "dev-ord-a", userId: "user-order", timestamp: "2026-04-01T08:00:00.000Z" });
    insertEvent(db, { eventName: "Second", deviceId: "dev-ord-a", userId: "user-order", timestamp: "2026-04-02T09:00:00.000Z" });
    insertEvent(db, { eventName: "Fourth", deviceId: "dev-ord-b", userId: "user-order", timestamp: "2026-04-04T11:00:00.000Z" });

    const res = await getUserProfile(
      makeProfileRequest("user-order"),
      makeProfileParams("user-order"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;
    expect(body.events.length).toBe(4);

    const names = body.events.map((e) => e.eventName);
    expect(names).toEqual(["First", "Second", "Third", "Fourth"]);

    const timestamps = body.events.map((e) => e.timestamp);
    const sorted = [...timestamps].sort();
    expect(timestamps).toEqual(sorted);
  });

  // -------------------------------------------------------------------------
  // 4. Anonymous events included via identity resolution
  // -------------------------------------------------------------------------

  it("includes pre-mapping anonymous events (device_id only, user_id null) from a cluster device", async () => {
    // Anonymous events recorded before the device was mapped to a user
    insertEvent(db, {
      eventName: "Anon Visit 1",
      deviceId: "dev-anon-f25",
      userId: null,
      timestamp: "2026-03-01T10:00:00.000Z",
    });
    insertEvent(db, {
      eventName: "Anon Visit 2",
      deviceId: "dev-anon-f25",
      userId: null,
      timestamp: "2026-03-02T10:00:00.000Z",
    });

    // Identity resolution: link device to user
    insertMapping(db, "dev-anon-f25", "user-resolved-f25");

    // Post-identification event with explicit user_id
    insertEvent(db, {
      eventName: "Signup Completed",
      deviceId: "dev-anon-f25",
      userId: "user-resolved-f25",
      timestamp: "2026-03-03T10:00:00.000Z",
    });

    const res = await getUserProfile(
      makeProfileRequest("user-resolved-f25"),
      makeProfileParams("user-resolved-f25"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    expect(body.eventCount).toBe(3);
    expect(body.eventsTotal).toBe(3);

    const eventNames = body.events.map((e) => e.eventName);
    expect(eventNames).toContain("Anon Visit 1");
    expect(eventNames).toContain("Anon Visit 2");
    expect(eventNames).toContain("Signup Completed");
  });

  // -------------------------------------------------------------------------
  // 5. Event pagination: limit respected, eventsTotal reflects full count
  // -------------------------------------------------------------------------

  it("returns exactly `limit` events and eventsTotal reflects the full unrestricted count (10 events, limit=3)", async () => {
    for (let i = 1; i <= 10; i++) {
      insertEvent(db, {
        eventName: "Page Viewed",
        userId: "user-paginated-f25",
        timestamp: `2026-04-${String(i).padStart(2, "0")}T10:00:00.000Z`,
      });
    }

    const res = await getUserProfile(
      makeProfileRequest("user-paginated-f25", { limit: 3, offset: 0 }),
      makeProfileParams("user-paginated-f25"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    expect(body.events.length).toBe(3);
    expect(body.eventsTotal).toBe(10);
    expect(body.eventCount).toBe(10);
  });

  // -------------------------------------------------------------------------
  // 6. Event pagination: offset yields a non-overlapping page
  // -------------------------------------------------------------------------

  it("offset pagination returns a different, non-overlapping page of events", async () => {
    for (let i = 1; i <= 6; i++) {
      insertEvent(db, {
        eventName: `Event ${i}`,
        userId: "user-offset-f25",
        timestamp: `2026-04-${String(i).padStart(2, "0")}T10:00:00.000Z`,
      });
    }

    const page1Res = await getUserProfile(
      makeProfileRequest("user-offset-f25", { limit: 3, offset: 0 }),
      makeProfileParams("user-offset-f25"),
    );
    const page2Res = await getUserProfile(
      makeProfileRequest("user-offset-f25", { limit: 3, offset: 3 }),
      makeProfileParams("user-offset-f25"),
    );

    expect(page1Res.status).toBe(200);
    expect(page2Res.status).toBe(200);

    const body1 = await page1Res.json() as UserProfileDetail;
    const body2 = await page2Res.json() as UserProfileDetail;

    expect(body1.events.length).toBe(3);
    expect(body2.events.length).toBe(3);

    // No event id should appear in both pages
    const ids1 = new Set(body1.events.map((e) => e.id));
    const ids2 = body2.events.map((e) => e.id);
    for (const id of ids2) {
      expect(ids1.has(id)).toBe(false);
    }

    // Both pages report the same total
    expect(body1.eventsTotal).toBe(6);
    expect(body2.eventsTotal).toBe(6);
  });

  // -------------------------------------------------------------------------
  // 7. String and numeric properties preserved in events
  // -------------------------------------------------------------------------

  it("deserialises string and numeric event properties correctly in the profile response", async () => {
    insertEvent(db, {
      eventName: "Purchase Completed",
      userId: "user-props-f25",
      timestamp: "2026-04-05T14:00:00.000Z",
      properties: {
        plan: "pro",
        amount: 99.99,
        trial: false,
        quantity: 3,
      },
    });

    const res = await getUserProfile(
      makeProfileRequest("user-props-f25"),
      makeProfileParams("user-props-f25"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;
    expect(body.events.length).toBe(1);

    const props = body.events[0].properties as Record<string, unknown>;
    expect(props.plan).toBe("pro");
    expect(props.amount).toBe(99.99);
    expect(typeof props.amount).toBe("number");
    expect(props.trial).toBe(false);
    expect(props.quantity).toBe(3);
    expect(typeof props.quantity).toBe("number");
  });

  // -------------------------------------------------------------------------
  // 8. resolvedUserId computed from device mapping for anonymous events
  // -------------------------------------------------------------------------

  it("sets resolvedUserId from the identity mapping for events that have device_id but no user_id", async () => {
    insertMapping(db, "dev-resolve-f25", "user-from-mapping");

    // An anonymous event — device_id set, user_id null
    insertEvent(db, {
      eventName: "Anonymous Event",
      deviceId: "dev-resolve-f25",
      userId: null,
      timestamp: "2026-04-01T09:00:00.000Z",
    });

    // An identified event — both device_id and user_id set
    insertEvent(db, {
      eventName: "Identified Event",
      deviceId: "dev-resolve-f25",
      userId: "user-from-mapping",
      timestamp: "2026-04-01T10:00:00.000Z",
    });

    const res = await getUserProfile(
      makeProfileRequest("user-from-mapping"),
      makeProfileParams("user-from-mapping"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;
    expect(body.events.length).toBe(2);

    // Both events should have resolvedUserId equal to the mapped user
    for (const event of body.events) {
      expect(event.resolvedUserId).toBe("user-from-mapping");
    }

    // The anonymous event specifically should have userId: null but resolvedUserId set
    const anonEvent = body.events.find((e) => e.eventName === "Anonymous Event");
    expect(anonEvent).toBeDefined();
    expect(anonEvent!.userId).toBeNull();
    expect(anonEvent!.resolvedUserId).toBe("user-from-mapping");
  });

  // -------------------------------------------------------------------------
  // 9. Empty deviceIds for user with only direct (userId-bearing) events
  // -------------------------------------------------------------------------

  it("returns empty deviceIds array when the user has no device identity mappings", async () => {
    // All events have user_id set directly — no device mappings
    insertEvent(db, {
      eventName: "Direct Event 1",
      deviceId: null,
      userId: "user-direct-only",
      timestamp: "2026-04-01T10:00:00.000Z",
    });
    insertEvent(db, {
      eventName: "Direct Event 2",
      deviceId: null,
      userId: "user-direct-only",
      timestamp: "2026-04-02T10:00:00.000Z",
    });

    const res = await getUserProfile(
      makeProfileRequest("user-direct-only"),
      makeProfileParams("user-direct-only"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    expect(body.userId).toBe("user-direct-only");
    expect(Array.isArray(body.deviceIds)).toBe(true);
    expect(body.deviceIds).toHaveLength(0);
    expect(body.eventCount).toBe(2);
  });
});
