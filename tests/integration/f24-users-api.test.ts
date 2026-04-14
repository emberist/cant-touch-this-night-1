/**
 * F24 — Integration tests for user search and profile detail route handlers.
 *
 * Covers the sprint contract criteria from features/F24-plan.md:
 *   - GET /api/users exports `GET`
 *   - GET /api/users/[userId] exports `GET`
 *   - Search by user identity (e.g., email) returns matching profiles
 *   - Search by device identity returns matching profiles
 *   - Search returns anonymous users with userId: null
 *   - Missing query param returns 400 with error
 *   - Profile detail returns the identity cluster (user identity + all linked device identities)
 *   - Profile includes first seen and last seen timestamps
 *   - Profile includes all events from all linked devices in chronological order
 *   - Anonymous events (no user_id, but device in cluster) are included in the profile
 *   - Event pagination works: limit/offset respected, eventsTotal matches full count
 *   - Unknown userId returns 404 with error
 *
 * Pattern: mock @/lib/db so the route gets an isolated temp DB.
 * Route handlers are imported directly — no server startup required.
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
import { GET as searchUsers } from "@/app/api/users/route";
import { GET as getUserProfile } from "@/app/api/users/[userId]/route";
import type { UserSearchResponse, UserProfileDetail } from "@/lib/types";

// ---------------------------------------------------------------------------
// Schema — mirrors the production schema from getDb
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
  return join(tmpdir(), `minipanel-f24-${randomBytes(8).toString("hex")}.db`);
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
    opts.id ?? `evt-${++counter}`,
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

function makeSearchRequest(query: string): Request {
  const url = query === ""
    ? "http://localhost:3000/api/users"
    : `http://localhost:3000/api/users?query=${encodeURIComponent(query)}`;
  return new Request(url, { method: "GET" });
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

describe("F24 — GET /api/users and GET /api/users/[userId]", () => {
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
  // Export checks
  // -------------------------------------------------------------------------

  it("GET /api/users route exports a GET function", () => {
    expect(typeof searchUsers).toBe("function");
  });

  it("GET /api/users/[userId] route exports a GET function", () => {
    expect(typeof getUserProfile).toBe("function");
  });

  // -------------------------------------------------------------------------
  // User search — missing query param
  // -------------------------------------------------------------------------

  it("returns 400 with error when query param is missing from GET /api/users", async () => {
    const req = new Request("http://localhost:3000/api/users", { method: "GET" });
    const res = await searchUsers(req);

    expect(res.status).toBe(400);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // User search — by user identity
  // -------------------------------------------------------------------------

  it("returns 200 with matching users array when searching by user identity substring", async () => {
    insertEvent(db, { eventName: "Page Viewed", userId: "alice@example.com", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Button Clicked", userId: "alice@example.com", timestamp: "2026-04-01T11:00:00.000Z" });

    const res = await searchUsers(makeSearchRequest("alice"));

    expect(res.status).toBe(200);
    const body = await res.json() as UserSearchResponse;
    expect(Array.isArray(body.users)).toBe(true);
    expect(body.users.length).toBeGreaterThan(0);

    const aliceEntry = body.users.find(
      (u) => u.userId === "alice@example.com",
    );
    expect(aliceEntry).toBeDefined();
  });

  it("returns correct eventCount and lastSeen in user summary when searching by user identity", async () => {
    insertEvent(db, { eventName: "Page Viewed", userId: "alice@example.com", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Button Clicked", userId: "alice@example.com", timestamp: "2026-04-10T15:00:00.000Z" });

    const res = await searchUsers(makeSearchRequest("alice@example.com"));

    expect(res.status).toBe(200);
    const body = await res.json() as UserSearchResponse;
    const aliceEntry = body.users.find((u) => u.userId === "alice@example.com");
    expect(aliceEntry).toBeDefined();
    expect(aliceEntry!.eventCount).toBe(2);
    // lastSeen should be the later timestamp
    expect(aliceEntry!.lastSeen).toContain("2026-04-10");
  });

  // -------------------------------------------------------------------------
  // User search — by device identity (mapped user)
  // -------------------------------------------------------------------------

  it("returns matching user profile when searching by a device identity that is mapped to a user", async () => {
    insertMapping(db, "device-ABC", "bob@example.com");
    insertEvent(db, { eventName: "Page Viewed", deviceId: "device-ABC", timestamp: "2026-04-05T09:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "device-ABC", timestamp: "2026-04-05T09:30:00.000Z" });

    const res = await searchUsers(makeSearchRequest("device-ABC"));

    expect(res.status).toBe(200);
    const body = await res.json() as UserSearchResponse;
    expect(body.users.length).toBeGreaterThan(0);

    // Should surface bob's profile (device-ABC resolves to bob)
    const bobEntry = body.users.find(
      (u) => u.userId === "bob@example.com" || u.deviceId === "device-ABC",
    );
    expect(bobEntry).toBeDefined();
  });

  // -------------------------------------------------------------------------
  // User search — anonymous user (device with no mapping)
  // -------------------------------------------------------------------------

  it("returns anonymous user summary (userId: null) when searching by an unmapped device identity", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "anon-device-XYZ", timestamp: "2026-04-03T08:00:00.000Z" });
    insertEvent(db, { eventName: "Button Clicked", deviceId: "anon-device-XYZ", timestamp: "2026-04-03T08:30:00.000Z" });

    const res = await searchUsers(makeSearchRequest("anon-device-XYZ"));

    expect(res.status).toBe(200);
    const body = await res.json() as UserSearchResponse;
    expect(body.users.length).toBeGreaterThan(0);

    const anonEntry = body.users.find((u) => u.deviceId === "anon-device-XYZ");
    expect(anonEntry).toBeDefined();
    expect(anonEntry!.userId).toBeNull();
  });

  // -------------------------------------------------------------------------
  // User search — response shape
  // -------------------------------------------------------------------------

  it("each user summary in search results has userId, deviceId, eventCount, and lastSeen fields", async () => {
    insertEvent(db, { eventName: "Page Viewed", userId: "carol@example.com", timestamp: "2026-04-07T12:00:00.000Z" });

    const res = await searchUsers(makeSearchRequest("carol"));

    expect(res.status).toBe(200);
    const body = await res.json() as UserSearchResponse;
    expect(body.users.length).toBeGreaterThan(0);

    for (const user of body.users) {
      expect("userId" in user).toBe(true);
      expect("deviceId" in user).toBe(true);
      expect(typeof user.eventCount).toBe("number");
      expect(typeof user.lastSeen).toBe("string");
      expect(user.lastSeen.length).toBeGreaterThan(0);
    }
  });

  it("limits search results to at most 20 entries", async () => {
    // Insert 25 distinct users
    for (let i = 0; i < 25; i++) {
      insertEvent(db, {
        eventName: "Page Viewed",
        userId: `testuser-${i}@example.com`,
        timestamp: `2026-04-01T${String(i % 24).padStart(2, "0")}:00:00.000Z`,
      });
    }

    const res = await searchUsers(makeSearchRequest("testuser"));

    expect(res.status).toBe(200);
    const body = await res.json() as UserSearchResponse;
    expect(body.users.length).toBeLessThanOrEqual(20);
  });

  // -------------------------------------------------------------------------
  // Profile detail — 404 for unknown user
  // -------------------------------------------------------------------------

  it("returns 404 with error for an unknown userId that has no events or mappings", async () => {
    const res = await getUserProfile(
      makeProfileRequest("nonexistent-user-id"),
      makeProfileParams("nonexistent-user-id"),
    );

    expect(res.status).toBe(404);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // Profile detail — identity cluster
  // -------------------------------------------------------------------------

  it("returns the identity cluster (userId + all linked deviceIds) in the profile", async () => {
    insertMapping(db, "device-1", "user-X");
    insertMapping(db, "device-2", "user-X");
    insertEvent(db, { eventName: "Page Viewed", deviceId: "device-1", userId: "user-X", timestamp: "2026-04-01T10:00:00.000Z" });

    const res = await getUserProfile(
      makeProfileRequest("user-X"),
      makeProfileParams("user-X"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;
    expect(body.userId).toBe("user-X");
    expect(Array.isArray(body.deviceIds)).toBe(true);
    expect(body.deviceIds).toContain("device-1");
    expect(body.deviceIds).toContain("device-2");
  });

  // -------------------------------------------------------------------------
  // Profile detail — firstSeen and lastSeen
  // -------------------------------------------------------------------------

  it("includes firstSeen and lastSeen timestamps derived from the user's events", async () => {
    insertEvent(db, { eventName: "First Event", userId: "user-Q", timestamp: "2026-03-01T08:00:00.000Z" });
    insertEvent(db, { eventName: "Middle Event", userId: "user-Q", timestamp: "2026-03-15T12:00:00.000Z" });
    insertEvent(db, { eventName: "Last Event", userId: "user-Q", timestamp: "2026-04-10T16:00:00.000Z" });

    const res = await getUserProfile(
      makeProfileRequest("user-Q"),
      makeProfileParams("user-Q"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;
    expect(typeof body.firstSeen).toBe("string");
    expect(typeof body.lastSeen).toBe("string");
    expect(body.firstSeen).toContain("2026-03-01");
    expect(body.lastSeen).toContain("2026-04-10");
  });

  // -------------------------------------------------------------------------
  // Profile detail — events from all linked devices in chronological order
  // -------------------------------------------------------------------------

  it("returns events from all linked devices in chronological order (oldest first)", async () => {
    insertMapping(db, "dev-alpha", "user-multi");
    insertMapping(db, "dev-beta", "user-multi");

    // Insert events out of chronological order across both devices
    insertEvent(db, { eventName: "Event C", deviceId: "dev-beta",  userId: "user-multi", timestamp: "2026-04-03T10:00:00.000Z" });
    insertEvent(db, { eventName: "Event A", deviceId: "dev-alpha", userId: "user-multi", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Event B", deviceId: "dev-beta",  userId: "user-multi", timestamp: "2026-04-02T10:00:00.000Z" });

    const res = await getUserProfile(
      makeProfileRequest("user-multi"),
      makeProfileParams("user-multi"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;
    expect(body.events.length).toBe(3);

    // Events must be in chronological order (oldest first)
    const timestamps = body.events.map((e) => e.timestamp);
    const sorted = [...timestamps].sort();
    expect(timestamps).toEqual(sorted);

    // Verify event names appear in time-sorted order
    expect(body.events[0].eventName).toBe("Event A");
    expect(body.events[1].eventName).toBe("Event B");
    expect(body.events[2].eventName).toBe("Event C");
  });

  // -------------------------------------------------------------------------
  // Profile detail — anonymous events merged via identity resolution
  // -------------------------------------------------------------------------

  it("includes anonymous events (userId: null) from cluster devices in the profile", async () => {
    // Insert anonymous events for a device BEFORE any mapping exists
    insertEvent(db, { eventName: "Anon Page View", deviceId: "dev-anon", userId: null, timestamp: "2026-04-01T09:00:00.000Z" });
    insertEvent(db, { eventName: "Anon Button Click", deviceId: "dev-anon", userId: null, timestamp: "2026-04-01T09:05:00.000Z" });

    // Now create a mapping (identity resolution) linking device to a user
    insertMapping(db, "dev-anon", "user-resolved");

    // Also insert a post-identification event with explicit user_id
    insertEvent(db, { eventName: "Signup Completed", deviceId: "dev-anon", userId: "user-resolved", timestamp: "2026-04-01T10:00:00.000Z" });

    const res = await getUserProfile(
      makeProfileRequest("user-resolved"),
      makeProfileParams("user-resolved"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    // All 3 events should appear: 2 anonymous + 1 identified
    expect(body.eventCount).toBe(3);
    expect(body.events.length).toBe(3);

    const eventNames = body.events.map((e) => e.eventName);
    expect(eventNames).toContain("Anon Page View");
    expect(eventNames).toContain("Anon Button Click");
    expect(eventNames).toContain("Signup Completed");
  });

  // -------------------------------------------------------------------------
  // Profile detail — event pagination
  // -------------------------------------------------------------------------

  it("respects limit and offset for event pagination and returns correct eventsTotal", async () => {
    // Insert 5 events for the same user
    const times = [
      "2026-04-01T01:00:00.000Z",
      "2026-04-01T02:00:00.000Z",
      "2026-04-01T03:00:00.000Z",
      "2026-04-01T04:00:00.000Z",
      "2026-04-01T05:00:00.000Z",
    ];
    for (const ts of times) {
      insertEvent(db, { eventName: "Page Viewed", userId: "user-paged", timestamp: ts });
    }

    const res = await getUserProfile(
      makeProfileRequest("user-paged", { limit: 2, offset: 0 }),
      makeProfileParams("user-paged"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    // Only 2 events returned (limit respected)
    expect(body.events.length).toBe(2);
    // But total reflects all 5 events
    expect(body.eventsTotal).toBe(5);
  });

  it("returns the correct page of events when offset is applied", async () => {
    const times = [
      "2026-04-01T01:00:00.000Z",
      "2026-04-01T02:00:00.000Z",
      "2026-04-01T03:00:00.000Z",
      "2026-04-01T04:00:00.000Z",
    ];
    for (const ts of times) {
      insertEvent(db, { eventName: "Page Viewed", userId: "user-offset", timestamp: ts });
    }

    // Get page 1 (first 2 events)
    const res1 = await getUserProfile(
      makeProfileRequest("user-offset", { limit: 2, offset: 0 }),
      makeProfileParams("user-offset"),
    );
    const body1 = await res1.json() as UserProfileDetail;

    // Get page 2 (next 2 events)
    const res2 = await getUserProfile(
      makeProfileRequest("user-offset", { limit: 2, offset: 2 }),
      makeProfileParams("user-offset"),
    );
    const body2 = await res2.json() as UserProfileDetail;

    expect(body1.events.length).toBe(2);
    expect(body2.events.length).toBe(2);

    // Pages should not overlap
    const ids1 = body1.events.map((e) => e.id);
    const ids2 = body2.events.map((e) => e.id);
    const overlap = ids1.filter((id) => ids2.includes(id));
    expect(overlap).toHaveLength(0);
  });

  // -------------------------------------------------------------------------
  // Profile detail — response shape
  // -------------------------------------------------------------------------

  it("profile detail response includes userId, deviceIds, firstSeen, lastSeen, eventCount, events, eventsTotal", async () => {
    insertEvent(db, { eventName: "Page Viewed", userId: "user-shape", timestamp: "2026-04-01T10:00:00.000Z" });

    const res = await getUserProfile(
      makeProfileRequest("user-shape"),
      makeProfileParams("user-shape"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;

    expect(body).toHaveProperty("userId");
    expect(body).toHaveProperty("deviceIds");
    expect(body).toHaveProperty("firstSeen");
    expect(body).toHaveProperty("lastSeen");
    expect(body).toHaveProperty("eventCount");
    expect(body).toHaveProperty("events");
    expect(body).toHaveProperty("eventsTotal");

    expect(typeof body.userId).toBe("string");
    expect(Array.isArray(body.deviceIds)).toBe(true);
    expect(typeof body.firstSeen).toBe("string");
    expect(typeof body.lastSeen).toBe("string");
    expect(typeof body.eventCount).toBe("number");
    expect(Array.isArray(body.events)).toBe(true);
    expect(typeof body.eventsTotal).toBe("number");
  });

  it("each event in profile detail has id, eventName, timestamp, deviceId, userId, and resolvedUserId fields", async () => {
    insertMapping(db, "dev-shape", "user-event-shape");
    insertEvent(db, {
      eventName: "Page Viewed",
      deviceId: "dev-shape",
      userId: "user-event-shape",
      timestamp: "2026-04-01T10:00:00.000Z",
      properties: { page: "/home" },
    });

    const res = await getUserProfile(
      makeProfileRequest("user-event-shape"),
      makeProfileParams("user-event-shape"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;
    expect(body.events.length).toBe(1);

    const event = body.events[0];
    expect(typeof event.id).toBe("string");
    expect(event.eventName).toBe("Page Viewed");
    expect(typeof event.timestamp).toBe("string");
    expect("deviceId" in event).toBe(true);
    expect("userId" in event).toBe(true);
    expect("resolvedUserId" in event).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Profile detail — total event count matches events across all linked devices
  // -------------------------------------------------------------------------

  it("eventCount reflects events from ALL linked devices (including events with only deviceId)", async () => {
    insertMapping(db, "dev-A", "user-Z");
    insertMapping(db, "dev-B", "user-Z");

    // 2 events on dev-A with user_id set
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-A", userId: "user-Z", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Button Clicked", deviceId: "dev-A", userId: "user-Z", timestamp: "2026-04-01T11:00:00.000Z" });

    // 3 events on dev-B with no user_id (anonymous, but in cluster)
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-B", userId: null, timestamp: "2026-04-02T09:00:00.000Z" });
    insertEvent(db, { eventName: "Feature Used", deviceId: "dev-B", userId: null, timestamp: "2026-04-02T09:10:00.000Z" });
    insertEvent(db, { eventName: "Purchase Completed", deviceId: "dev-B", userId: null, timestamp: "2026-04-02T09:20:00.000Z" });

    const res = await getUserProfile(
      makeProfileRequest("user-Z"),
      makeProfileParams("user-Z"),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as UserProfileDetail;

    // Total: 2 (dev-A, attributed) + 3 (dev-B, anonymous but in cluster) = 5
    expect(body.eventCount).toBe(5);
    expect(body.eventsTotal).toBe(5);
  });
});
