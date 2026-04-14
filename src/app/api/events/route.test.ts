/**
 * Unit tests for POST /api/events (src/app/api/events/route.ts).
 *
 * Tests call the exported POST handler directly with `new Request(...)` — no
 * running server is needed.  The @/lib/db module is mocked so every call to
 * getDb() (in the route handler AND inside createMapping) returns a fresh
 * isolated SQLite database created for each test.
 *
 * DB isolation pattern: unique temp file per test, closed + deleted in afterEach.
 * (Same pattern as src/lib/identity.test.ts — see MEMORY.md TEST/F4.)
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
// The route does not exist yet — this import will fail until the generator
// implements src/app/api/events/route.ts.  That is expected.
import { GET, POST } from "./route";

// ---------------------------------------------------------------------------
// Schema SQL — mirrors src/lib/db.ts initSchema so we can seed a real DB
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

/** Build a POST Request with a JSON body. */
function makeRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe("POST /api/events", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
    dbPath = uniqueDbPath();
    db = new Database(dbPath);
    db.pragma("journal_mode = WAL");
    db.exec(SCHEMA_SQL);
    // Wire all getDb() calls in the route + identity module to our test DB.
    vi.mocked(getDb).mockReturnValue(db);
  });

  afterEach(() => {
    try { db.close(); } catch { /* ignore */ }
    try { rmSync(dbPath, { force: true }); } catch { /* ignore */ }
    vi.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. Valid event with both identities → 201 + id returned
  // -------------------------------------------------------------------------
  it("returns 201 and an id for a valid event with both deviceId and userId", async () => {
    const res = await POST(makeRequest({
      eventName: "Purchase Completed",
      deviceId: "device-1",
      userId: "user-1",
    }));

    expect(res.status).toBe(201);
    const body = await res.json() as { id: string };
    expect(body).toHaveProperty("id");
    expect(typeof body.id).toBe("string");
    expect(body.id.length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // 2. Event is persisted to the database
  // -------------------------------------------------------------------------
  it("persists the event to the database with correct fields", async () => {
    const res = await POST(makeRequest({
      eventName: "Purchase Completed",
      deviceId: "device-1",
      userId: "user-1",
    }));
    const { id } = await res.json() as { id: string };

    const row = db
      .prepare("SELECT id, event_name, device_id, user_id FROM events WHERE id = ?")
      .get(id) as { id: string; event_name: string; device_id: string; user_id: string } | undefined;

    expect(row).toBeDefined();
    expect(row?.event_name).toBe("Purchase Completed");
    expect(row?.device_id).toBe("device-1");
    expect(row?.user_id).toBe("user-1");
  });

  // -------------------------------------------------------------------------
  // 3. Identity mapping is created when both identities are present
  // -------------------------------------------------------------------------
  it("creates an identity mapping when both deviceId and userId are present", async () => {
    await POST(makeRequest({
      eventName: "Signup Completed",
      deviceId: "device-2",
      userId: "user-2",
    }));

    const mapping = db
      .prepare("SELECT user_id FROM identity_mappings WHERE device_id = ?")
      .get("device-2") as { user_id: string } | undefined;

    expect(mapping).toBeDefined();
    expect(mapping?.user_id).toBe("user-2");
  });

  // -------------------------------------------------------------------------
  // 4. Valid event with only deviceId
  // -------------------------------------------------------------------------
  it("returns 201 for a valid event with only deviceId", async () => {
    const res = await POST(makeRequest({ eventName: "Page Viewed", deviceId: "device-3" }));

    expect(res.status).toBe(201);
    const body = await res.json() as { id: string };
    expect(body).toHaveProperty("id");
  });

  it("does not create an identity mapping when only deviceId is provided", async () => {
    await POST(makeRequest({ eventName: "Page Viewed", deviceId: "device-3" }));

    const count = (
      db.prepare("SELECT COUNT(*) as cnt FROM identity_mappings WHERE device_id = ?")
        .get("device-3") as { cnt: number }
    ).cnt;

    expect(count).toBe(0);
  });

  // -------------------------------------------------------------------------
  // 5. Valid event with only userId
  // -------------------------------------------------------------------------
  it("returns 201 for a valid event with only userId", async () => {
    const res = await POST(makeRequest({ eventName: "Feature Used", userId: "user-3" }));

    expect(res.status).toBe(201);
    const body = await res.json() as { id: string };
    expect(body).toHaveProperty("id");
  });

  // -------------------------------------------------------------------------
  // 6. Missing eventName → 400
  // -------------------------------------------------------------------------
  it("rejects a request missing eventName with status 400", async () => {
    const res = await POST(makeRequest({ deviceId: "device-4" }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect(body.error.length).toBeGreaterThan(0);
  });

  it("rejects a request with an empty string eventName with status 400", async () => {
    const res = await POST(makeRequest({ eventName: "", deviceId: "device-4" }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
  });

  // -------------------------------------------------------------------------
  // 7. Missing both identities → 400
  // -------------------------------------------------------------------------
  it("rejects a request missing both deviceId and userId with status 400", async () => {
    const res = await POST(makeRequest({ eventName: "Page Viewed" }));

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect(body.error.length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // 8. No timestamp provided → server time is stored
  // -------------------------------------------------------------------------
  it("stores a server-generated timestamp when none is provided", async () => {
    const before = new Date().toISOString();

    const res = await POST(makeRequest({ eventName: "Button Clicked", deviceId: "device-5" }));
    const { id } = await res.json() as { id: string };

    const after = new Date().toISOString();

    const row = db
      .prepare("SELECT timestamp FROM events WHERE id = ?")
      .get(id) as { timestamp: string } | undefined;

    expect(row).toBeDefined();
    // Stored timestamp must fall within the test window
    expect(row!.timestamp >= before).toBe(true);
    expect(row!.timestamp <= after).toBe(true);
  });

  it("stores the provided timestamp when one is supplied", async () => {
    const timestamp = "2026-01-15T10:30:00.000Z";

    const res = await POST(makeRequest({
      eventName: "Button Clicked",
      deviceId: "device-5",
      timestamp,
    }));
    const { id } = await res.json() as { id: string };

    const row = db
      .prepare("SELECT timestamp FROM events WHERE id = ?")
      .get(id) as { timestamp: string } | undefined;

    expect(row?.timestamp).toBe(timestamp);
  });

  // -------------------------------------------------------------------------
  // 9. Properties are stored and retrievable as structured data
  // -------------------------------------------------------------------------
  it("stores properties as serialised JSON and round-trips them correctly", async () => {
    const properties = { page: "/pricing", duration: 42, isNewUser: true };

    const res = await POST(makeRequest({
      eventName: "Page Viewed",
      deviceId: "device-6",
      properties,
    }));
    const { id } = await res.json() as { id: string };

    const row = db
      .prepare("SELECT properties FROM events WHERE id = ?")
      .get(id) as { properties: string } | undefined;

    expect(row).toBeDefined();
    const stored = JSON.parse(row!.properties) as Record<string, unknown>;
    expect(stored.page).toBe("/pricing");
    expect(stored.duration).toBe(42);
    expect(stored.isNewUser).toBe(true);
  });

  it("stores an empty object when no properties are provided", async () => {
    const res = await POST(makeRequest({ eventName: "Page Viewed", deviceId: "device-7" }));
    const { id } = await res.json() as { id: string };

    const row = db
      .prepare("SELECT properties FROM events WHERE id = ?")
      .get(id) as { properties: string } | undefined;

    expect(row).toBeDefined();
    const stored = JSON.parse(row!.properties) as Record<string, unknown>;
    expect(stored).toEqual({});
  });

  // -------------------------------------------------------------------------
  // 10. Conflicting identity mapping → event still persisted, original intact
  // -------------------------------------------------------------------------
  it("still accepts the event when the identity mapping would conflict", async () => {
    // Pre-seed an existing mapping: device-X → user-Y
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("device-X", "user-Y", new Date().toISOString());

    // Send an event with a conflicting userId (device-X → user-Z would conflict)
    const res = await POST(makeRequest({
      eventName: "Page Viewed",
      deviceId: "device-X",
      userId: "user-Z",
    }));

    expect(res.status).toBe(201);
    const body = await res.json() as { id: string };
    expect(body).toHaveProperty("id");

    // Event must be in the DB
    const row = db
      .prepare("SELECT id FROM events WHERE id = ?")
      .get(body.id) as { id: string } | undefined;
    expect(row).toBeDefined();
  });

  it("preserves the original mapping when a conflicting mapping is attempted", async () => {
    // Pre-seed: device-X → user-Y
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("device-X", "user-Y", new Date().toISOString());

    // Attempt conflicting re-map via event ingestion
    await POST(makeRequest({
      eventName: "Page Viewed",
      deviceId: "device-X",
      userId: "user-Z",
    }));

    // Original mapping still intact
    const mapping = db
      .prepare("SELECT user_id FROM identity_mappings WHERE device_id = ?")
      .get("device-X") as { user_id: string } | undefined;
    expect(mapping?.user_id).toBe("user-Y");

    // No row for user-Z was created
    const countZ = (
      db.prepare("SELECT COUNT(*) as cnt FROM identity_mappings WHERE user_id = ?")
        .get("user-Z") as { cnt: number }
    ).cnt;
    expect(countZ).toBe(0);
  });

  // -------------------------------------------------------------------------
  // 11. Invalid JSON body → 400
  // -------------------------------------------------------------------------
  it("returns 400 for a request with invalid JSON", async () => {
    const req = new Request("http://localhost:3000/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-valid-json{",
    });

    const res = await POST(req);

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body).toHaveProperty("error");
  });

    // -------------------------------------------------------------------------
  // 12. Each event gets a unique id
  // -------------------------------------------------------------------------
  it("generates a unique id for each event", async () => {
    const res1 = await POST(makeRequest({ eventName: "Page Viewed", deviceId: "device-8" }));
    const res2 = await POST(makeRequest({ eventName: "Page Viewed", deviceId: "device-8" }));

    const { id: id1 } = await res1.json() as { id: string };
    const { id: id2 } = await res2.json() as { id: string };

    expect(id1).not.toBe(id2);
  });
});

// ---------------------------------------------------------------------------
// GET /api/events suite
// ---------------------------------------------------------------------------

/** Build a GET Request with optional URL query parameters. */
function makeGetRequest(params: Record<string, string | number> = {}): Request {
  const url = new URL("http://localhost:3000/api/events");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  return new Request(url.toString(), { method: "GET" });
}

/** Insert a raw event row directly (used for GET test setup without going through POST). */
function insertEventRow(
  db: Database.Database,
  opts: {
    id: string;
    eventName: string;
    deviceId?: string | null;
    userId?: string | null;
    properties?: Record<string, unknown>;
    timestamp: string;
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
    JSON.stringify(opts.properties ?? {}),
    opts.timestamp,
  );
}

describe("GET /api/events", () => {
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
  // 1. Events returned in reverse chronological order
  // -------------------------------------------------------------------------
  it("returns events in reverse chronological order (newest first)", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-1" });
    insertEventRow(db, { id: "e2", eventName: "Page Viewed", timestamp: "2026-01-03T10:00:00.000Z", deviceId: "dev-2" });
    insertEventRow(db, { id: "e3", eventName: "Page Viewed", timestamp: "2026-01-02T10:00:00.000Z", deviceId: "dev-3" });

    const res = await GET(makeGetRequest());
    expect(res.status).toBe(200);
    const body = await res.json() as { events: Array<{ id: string; timestamp: string }>; total: number };

    const ids = body.events.map((e) => e.id);
    // e2 (Jan 3) → e3 (Jan 2) → e1 (Jan 1)
    expect(ids.indexOf("e2")).toBeLessThan(ids.indexOf("e3"));
    expect(ids.indexOf("e3")).toBeLessThan(ids.indexOf("e1"));
  });

  // -------------------------------------------------------------------------
  // 2. Each event includes resolvedUserId field
  // -------------------------------------------------------------------------
  it("includes a resolvedUserId of null for an anonymous event with no mapping", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-anon" });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: Array<{ id: string; resolvedUserId: unknown }> };

    const event = body.events.find((e) => e.id === "e1");
    expect(event).toBeDefined();
    expect(Object.prototype.hasOwnProperty.call(event, "resolvedUserId")).toBe(true);
    expect(event?.resolvedUserId).toBeNull();
  });

  it("includes resolvedUserId populated from the identity mapping for a mapped device", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-mapped" });
    // Seed an identity mapping directly
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("dev-mapped", "user-identified", new Date().toISOString());

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: Array<{ id: string; resolvedUserId: string | null }> };

    const event = body.events.find((e) => e.id === "e1");
    expect(event?.resolvedUserId).toBe("user-identified");
  });

  it("includes the explicit userId as resolvedUserId when the event carries a user identity", async () => {
    insertEventRow(db, { id: "e1", eventName: "Signup Completed", timestamp: "2026-01-01T10:00:00.000Z", userId: "user-explicit" });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: Array<{ id: string; resolvedUserId: string | null }> };

    const event = body.events.find((e) => e.id === "e1");
    expect(event?.resolvedUserId).toBe("user-explicit");
  });

  // -------------------------------------------------------------------------
  // 3. Filtering by eventName
  // -------------------------------------------------------------------------
  it("returns only events matching the provided eventName filter", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-1" });
    insertEventRow(db, { id: "e2", eventName: "Button Clicked", timestamp: "2026-01-02T10:00:00.000Z", deviceId: "dev-2" });
    insertEventRow(db, { id: "e3", eventName: "Page Viewed", timestamp: "2026-01-03T10:00:00.000Z", deviceId: "dev-3" });

    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    const body = await res.json() as { events: Array<{ eventName: string }>; total: number };

    expect(body.events.every((e) => e.eventName === "Page Viewed")).toBe(true);
    // e2 must not be present
    expect(body.events).toHaveLength(2);
  });

  it("returns all events when no eventName filter is provided", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-1" });
    insertEventRow(db, { id: "e2", eventName: "Button Clicked", timestamp: "2026-01-02T10:00:00.000Z", deviceId: "dev-2" });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: Array<{ id: string }>; total: number };

    expect(body.events).toHaveLength(2);
    expect(body.total).toBe(2);
  });

  // -------------------------------------------------------------------------
  // 4. Pagination — limit and offset
  // -------------------------------------------------------------------------
  it("returns only limit events when limit param is provided", async () => {
    for (let i = 1; i <= 5; i++) {
      insertEventRow(db, { id: `e${i}`, eventName: "Page Viewed", timestamp: `2026-01-0${i}T10:00:00.000Z`, deviceId: `dev-${i}` });
    }

    const res = await GET(makeGetRequest({ limit: 2, offset: 0 }));
    const body = await res.json() as { events: unknown[]; total: number };

    expect(body.events).toHaveLength(2);
    expect(body.total).toBe(5);
  });

  it("returns a different page when offset is applied", async () => {
    for (let i = 1; i <= 5; i++) {
      // Use timestamps that differ by hour to guarantee order
      insertEventRow(db, { id: `e${i}`, eventName: "Page Viewed", timestamp: `2026-01-01T0${i}:00:00.000Z`, deviceId: `dev-${i}` });
    }

    const res1 = await GET(makeGetRequest({ limit: 2, offset: 0 }));
    const res2 = await GET(makeGetRequest({ limit: 2, offset: 2 }));

    const body1 = await res1.json() as { events: Array<{ id: string }> };
    const body2 = await res2.json() as { events: Array<{ id: string }> };

    const ids1 = body1.events.map((e) => e.id);
    const ids2 = body2.events.map((e) => e.id);

    // No overlap between pages
    expect(ids1.some((id) => ids2.includes(id))).toBe(false);
  });

  it("returns an empty events array when offset exceeds total count", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-1" });

    const res = await GET(makeGetRequest({ limit: 10, offset: 100 }));
    const body = await res.json() as { events: unknown[]; total: number };

    expect(body.events).toHaveLength(0);
    expect(body.total).toBe(1); // total still reflects real count
  });

  // -------------------------------------------------------------------------
  // 5. Total count is returned alongside the event list
  // -------------------------------------------------------------------------
  it("returns the correct total count without a filter", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-1" });
    insertEventRow(db, { id: "e2", eventName: "Page Viewed", timestamp: "2026-01-02T10:00:00.000Z", deviceId: "dev-2" });
    insertEventRow(db, { id: "e3", eventName: "Button Clicked", timestamp: "2026-01-03T10:00:00.000Z", deviceId: "dev-3" });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: unknown[]; total: number };

    expect(body.total).toBe(3);
    expect(typeof body.total).toBe("number");
  });

  it("returns the correct total count when an eventName filter is applied", async () => {
    insertEventRow(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-01-01T10:00:00.000Z", deviceId: "dev-1" });
    insertEventRow(db, { id: "e2", eventName: "Page Viewed", timestamp: "2026-01-02T10:00:00.000Z", deviceId: "dev-2" });
    insertEventRow(db, { id: "e3", eventName: "Button Clicked", timestamp: "2026-01-03T10:00:00.000Z", deviceId: "dev-3" });

    const res = await GET(makeGetRequest({ eventName: "Page Viewed" }));
    const body = await res.json() as { events: unknown[]; total: number };

    expect(body.total).toBe(2);
  });

  it("total count reflects full dataset even when limit is applied", async () => {
    for (let i = 1; i <= 5; i++) {
      insertEventRow(db, { id: `e${i}`, eventName: "Page Viewed", timestamp: `2026-01-0${i}T10:00:00.000Z`, deviceId: `dev-${i}` });
    }

    const res = await GET(makeGetRequest({ limit: 2 }));
    const body = await res.json() as { events: unknown[]; total: number };

    expect(body.total).toBe(5);
    expect(body.events).toHaveLength(2);
  });

  // -------------------------------------------------------------------------
  // 6. Properties returned as structured objects (not raw JSON strings)
  // -------------------------------------------------------------------------
  it("returns properties as a parsed object, not a raw JSON string", async () => {
    insertEventRow(db, {
      id: "e1",
      eventName: "Purchase Completed",
      timestamp: "2026-01-01T10:00:00.000Z",
      deviceId: "dev-1",
      properties: { page: "/checkout", amount: 99, isProUser: true },
    });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: Array<{ id: string; properties: unknown }> };

    const event = body.events.find((e) => e.id === "e1");
    expect(event).toBeDefined();
    // properties must be an object, not a string
    expect(typeof event?.properties).toBe("object");
    expect(event?.properties).not.toBeNull();

    const props = event?.properties as Record<string, unknown>;
    expect(props.page).toBe("/checkout");
    expect(props.amount).toBe(99);
    expect(props.isProUser).toBe(true);
  });

  it("returns an empty object for events with no properties", async () => {
    insertEventRow(db, {
      id: "e1",
      eventName: "Page Viewed",
      timestamp: "2026-01-01T10:00:00.000Z",
      deviceId: "dev-1",
    });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: Array<{ id: string; properties: unknown }> };

    const event = body.events.find((e) => e.id === "e1");
    expect(event?.properties).toEqual({});
  });

  // -------------------------------------------------------------------------
  // 7. Default page size enforced when no limit provided
  // -------------------------------------------------------------------------
  it("applies DEFAULT_PAGE_SIZE when no limit param is given", async () => {
    // Insert DEFAULT_PAGE_SIZE + 10 events to confirm the cap is enforced
    const { DEFAULT_PAGE_SIZE } = await import("@/lib/constants");
    for (let i = 0; i < DEFAULT_PAGE_SIZE + 10; i++) {
      const pad = String(i).padStart(4, "0");
      insertEventRow(db, {
        id: `e${pad}`,
        eventName: "Page Viewed",
        timestamp: `2026-01-01T${String(Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}:00.000Z`,
        deviceId: `dev-${pad}`,
      });
    }

    const res = await GET(makeGetRequest({})); // no limit
    const body = await res.json() as { events: unknown[]; total: number };

    expect(body.events.length).toBeLessThanOrEqual(DEFAULT_PAGE_SIZE);
    expect(body.total).toBe(DEFAULT_PAGE_SIZE + 10);
  });

  // -------------------------------------------------------------------------
  // 8. Limit is clamped to MAX_PAGE_SIZE
  // -------------------------------------------------------------------------
  it("clamps limit to MAX_PAGE_SIZE when an over-limit value is requested", async () => {
    const { MAX_PAGE_SIZE } = await import("@/lib/constants");
    // Insert MAX_PAGE_SIZE + 5 events
    for (let i = 0; i < MAX_PAGE_SIZE + 5; i++) {
      const pad = String(i).padStart(4, "0");
      insertEventRow(db, {
        id: `e${pad}`,
        eventName: "Page Viewed",
        timestamp: `2026-01-01T00:00:${String(i % 60).padStart(2, "0")}.000Z`,
        deviceId: `dev-${pad}`,
      });
    }

    const res = await GET(makeGetRequest({ limit: MAX_PAGE_SIZE + 100 }));
    const body = await res.json() as { events: unknown[]; total: number };

    expect(body.events.length).toBeLessThanOrEqual(MAX_PAGE_SIZE);
  });

  // -------------------------------------------------------------------------
  // 9. Response shape — top-level keys
  // -------------------------------------------------------------------------
  it("response always contains both 'events' array and numeric 'total' key", async () => {
    const res = await GET(makeGetRequest());
    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;

    expect(Array.isArray(body.events)).toBe(true);
    expect(typeof body.total).toBe("number");
  });

  // -------------------------------------------------------------------------
  // 10. Each returned event has the expected camelCase fields
  // -------------------------------------------------------------------------
  it("returned events include all required camelCase fields", async () => {
    insertEventRow(db, {
      id: "e1",
      eventName: "Page Viewed",
      timestamp: "2026-01-01T10:00:00.000Z",
      deviceId: "dev-1",
    });

    const res = await GET(makeGetRequest());
    const body = await res.json() as { events: Array<Record<string, unknown>> };

    const event = body.events[0];
    expect(event).toBeDefined();
    for (const field of ["id", "eventName", "deviceId", "userId", "properties", "timestamp", "resolvedUserId"]) {
      expect(Object.prototype.hasOwnProperty.call(event, field), `missing field: ${field}`).toBe(true);
    }
  });
});
