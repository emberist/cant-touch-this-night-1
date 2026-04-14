/**
 * Unit tests for the sample data generator (src/lib/seed.ts) and the
 * clearAllData helper (src/lib/db.ts).
 *
 * DB isolation pattern: unique on-disk temp file per test (same approach as
 * identity.test.ts).  seedDatabase / seedIfEmpty / clearAllData all accept an
 * optional `db` parameter so we supply the test DB directly — the production
 * database is never touched.
 *
 * The "data volume and variety" describe block uses beforeAll to seed once and
 * share the result across all read-only checks, avoiding 10 × 10k-row seeds.
 * Mutation tests (idempotency, clear-before-regenerate) run in their own
 * describe blocks with independent beforeEach setup.
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearAllData, closeDb, getDb } from "@/lib/db";
import { seedDatabase, seedIfEmpty } from "@/lib/seed";
import type Database from "better-sqlite3";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-test-${randomBytes(8).toString("hex")}.db`);
}

// ---------------------------------------------------------------------------
// clearAllData
// ---------------------------------------------------------------------------

describe("clearAllData", () => {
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

  it("removes all rows from the events table", () => {
    db.prepare(
      "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("e1", "Page Viewed", "d1", null, "{}", new Date().toISOString());
    db.prepare(
      "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("e2", "Button Clicked", "d2", null, "{}", new Date().toISOString());

    clearAllData(db);

    const { cnt } = db
      .prepare("SELECT COUNT(*) as cnt FROM events")
      .get() as { cnt: number };
    expect(cnt).toBe(0);
  });

  it("removes all rows from the identity_mappings table", () => {
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("d1", "u1", new Date().toISOString());
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("d2", "u2", new Date().toISOString());

    clearAllData(db);

    const { cnt } = db
      .prepare("SELECT COUNT(*) as cnt FROM identity_mappings")
      .get() as { cnt: number };
    expect(cnt).toBe(0);
  });

  it("clears both tables in the same operation", () => {
    db.prepare(
      "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("e1", "Page Viewed", "d1", null, "{}", new Date().toISOString());
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("d1", "u1", new Date().toISOString());

    clearAllData(db);

    const evtCnt = (db.prepare("SELECT COUNT(*) as cnt FROM events").get() as { cnt: number }).cnt;
    const mapCnt = (
      db.prepare("SELECT COUNT(*) as cnt FROM identity_mappings").get() as { cnt: number }
    ).cnt;
    expect(evtCnt).toBe(0);
    expect(mapCnt).toBe(0);
  });

  it("does not throw when tables are already empty", () => {
    expect(() => clearAllData(db)).not.toThrow();
    const { cnt } = db
      .prepare("SELECT COUNT(*) as cnt FROM events")
      .get() as { cnt: number };
    expect(cnt).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// seedDatabase — data volume and variety (shared seed, read-only checks)
// ---------------------------------------------------------------------------

describe("seedDatabase — data volume and variety", () => {
  let dbPath: string;
  let db: Database.Database;

  beforeAll(() => {
    dbPath = uniqueDbPath();
    db = getDb(dbPath);
    seedDatabase(db);
  });

  afterAll(() => {
    closeDb(dbPath);
    try {
      rmSync(dbPath, { force: true });
    } catch {
      // ignore cleanup errors
    }
  });

  // Sprint contract: SELECT COUNT(*) FROM events returns ≥10,000
  it("inserts at least 10,000 events", () => {
    const { cnt } = db.prepare("SELECT COUNT(*) as cnt FROM events").get() as { cnt: number };
    expect(cnt).toBeGreaterThanOrEqual(10000);
  });

  // Sprint contract: SELECT COUNT(DISTINCT event_name) FROM events returns ≥5
  it("creates at least 5 distinct event types", () => {
    const { cnt } = db
      .prepare("SELECT COUNT(DISTINCT event_name) as cnt FROM events")
      .get() as { cnt: number };
    expect(cnt).toBeGreaterThanOrEqual(5);
  });

  // Sprint contract: SELECT COUNT(DISTINCT user_id) ... WHERE user_id IS NOT NULL returns ≥50
  it("creates at least 50 resolved users (distinct non-null user_id in events)", () => {
    const { cnt } = db
      .prepare("SELECT COUNT(DISTINCT user_id) as cnt FROM events WHERE user_id IS NOT NULL")
      .get() as { cnt: number };
    expect(cnt).toBeGreaterThanOrEqual(50);
  });

  // Sprint contract: SELECT COUNT(*) FROM identity_mappings returns ≥35
  it("creates at least 35 identity mappings", () => {
    const { cnt } = db
      .prepare("SELECT COUNT(*) as cnt FROM identity_mappings")
      .get() as { cnt: number };
    expect(cnt).toBeGreaterThanOrEqual(35);
  });

  // Sprint contract: SELECT COUNT(DISTINCT date(timestamp)) FROM events returns ≥25
  it("spans at least 25 distinct dates", () => {
    const { cnt } = db
      .prepare("SELECT COUNT(DISTINCT date(timestamp)) as cnt FROM events")
      .get() as { cnt: number };
    expect(cnt).toBeGreaterThanOrEqual(25);
  });

  // Sprint contract: events include string property values
  it("includes events with string property values", () => {
    const rows = db
      .prepare("SELECT properties FROM events LIMIT 500")
      .all() as Array<{ properties: string }>;
    const hasStringProp = rows.some((r) => {
      const props = JSON.parse(r.properties) as Record<string, unknown>;
      return Object.values(props).some((v) => typeof v === "string");
    });
    expect(hasStringProp).toBe(true);
  });

  // Sprint contract: events include numeric property values
  it("includes events with numeric property values", () => {
    const rows = db
      .prepare("SELECT properties FROM events LIMIT 500")
      .all() as Array<{ properties: string }>;
    const hasNumericProp = rows.some((r) => {
      const props = JSON.parse(r.properties) as Record<string, unknown>;
      return Object.values(props).some((v) => typeof v === "number");
    });
    expect(hasNumericProp).toBe(true);
  });

  // All 6 event types from the plan must be present
  it("generates all 6 documented event types", () => {
    const eventTypes = (
      db.prepare("SELECT DISTINCT event_name FROM events").all() as Array<{ event_name: string }>
    ).map((r) => r.event_name);

    expect(eventTypes).toContain("Page Viewed");
    expect(eventTypes).toContain("Button Clicked");
    expect(eventTypes).toContain("Signup Started");
    expect(eventTypes).toContain("Signup Completed");
    expect(eventTypes).toContain("Purchase Completed");
    expect(eventTypes).toContain("Feature Used");
  });

  // Retroactive attribution: every event whose device_id has a mapping must have user_id set
  it("leaves no unattributed events for devices that have a mapping (retroactive attribution applied)", () => {
    const unattributed = db
      .prepare(`
        SELECT e.id
        FROM events e
        JOIN identity_mappings m ON m.device_id = e.device_id
        WHERE e.user_id IS NULL
      `)
      .all() as Array<{ id: string }>;

    expect(unattributed).toHaveLength(0);
  });

  // Permanently anonymous users: some events must have no user_id and no mapping
  it("includes permanently anonymous events (device with no mapping, no user_id)", () => {
    const anonymousEvents = db
      .prepare(`
        SELECT e.id
        FROM events e
        LEFT JOIN identity_mappings m ON m.device_id = e.device_id
        WHERE e.user_id IS NULL AND m.device_id IS NULL
      `)
      .all() as Array<{ id: string }>;

    expect(anonymousEvents.length).toBeGreaterThan(0);
  });

  // Multi-device users: at least one user identity must have 2+ devices mapped
  it("includes at least one multi-device user (a user with 2+ device mappings)", () => {
    const multiDeviceUsers = db
      .prepare(`
        SELECT user_id, COUNT(*) as device_count
        FROM identity_mappings
        GROUP BY user_id
        HAVING device_count >= 2
      `)
      .all() as Array<{ user_id: string; device_count: number }>;

    expect(multiDeviceUsers.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// seedDatabase — idempotency and clear-before-regenerate
// ---------------------------------------------------------------------------

describe("seedDatabase — idempotency", () => {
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

  // Sprint contract: calling seedDatabase twice gives same count, not double
  it("calling seedDatabase twice produces the same event count (not doubled)", () => {
    seedDatabase(db);
    const { cnt: firstCount } = db
      .prepare("SELECT COUNT(*) as cnt FROM events")
      .get() as { cnt: number };

    seedDatabase(db);
    const { cnt: secondCount } = db
      .prepare("SELECT COUNT(*) as cnt FROM events")
      .get() as { cnt: number };

    expect(secondCount).toBe(firstCount);
  });

  it("removes existing data before regenerating (sentinel event is not present after seed)", () => {
    // Insert a sentinel that should not survive a seed
    db.prepare(
      "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("sentinel-id", "SentinelEvent", "d-sentinel", null, "{}", new Date().toISOString());

    seedDatabase(db);

    const sentinel = db
      .prepare("SELECT id FROM events WHERE id = ?")
      .get("sentinel-id") as { id: string } | undefined;
    expect(sentinel).toBeUndefined();
  });

  it("removes existing mappings before regenerating (sentinel mapping is not present after seed)", () => {
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run("sentinel-device", "sentinel-user", new Date().toISOString());

    seedDatabase(db);

    const mapping = db
      .prepare("SELECT device_id FROM identity_mappings WHERE device_id = ?")
      .get("sentinel-device") as { device_id: string } | undefined;
    expect(mapping).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// seedIfEmpty
// ---------------------------------------------------------------------------

describe("seedIfEmpty", () => {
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

  it("seeds the database when the events table is empty", () => {
    seedIfEmpty(db);
    const { cnt } = db.prepare("SELECT COUNT(*) as cnt FROM events").get() as { cnt: number };
    expect(cnt).toBeGreaterThanOrEqual(10000);
  });

  it("does not clear existing data when the events table already has rows", () => {
    // Insert a sentinel before calling seedIfEmpty
    db.prepare(
      "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
    ).run("sentinel-existing", "ExistingEvent", "d1", null, "{}", new Date().toISOString());

    seedIfEmpty(db);

    const sentinel = db
      .prepare("SELECT id FROM events WHERE id = ?")
      .get("sentinel-existing") as { id: string } | undefined;
    expect(sentinel).toBeDefined();
    expect(sentinel?.id).toBe("sentinel-existing");
  });

  it("leaves the event count unchanged when the database is already populated", () => {
    // Seed once so we have a known count
    seedDatabase(db);
    const { cnt: countBefore } = db
      .prepare("SELECT COUNT(*) as cnt FROM events")
      .get() as { cnt: number };

    // seedIfEmpty should be a no-op now
    seedIfEmpty(db);
    const { cnt: countAfter } = db
      .prepare("SELECT COUNT(*) as cnt FROM events")
      .get() as { cnt: number };

    expect(countAfter).toBe(countBefore);
  });
});
