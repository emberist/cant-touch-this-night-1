/**
 * F3 — SQLite storage unit tests (Vitest).
 *
 * Exercises `src/lib/db.ts` directly — no HTTP, no server startup.
 * Each test runs against a fresh temporary SQLite file for full isolation.
 *
 * These tests will fail (or error on import) until `src/lib/db.ts` is
 * implemented — that is expected and correct behaviour for a TDD workflow.
 *
 * Test runner:
 *   pnpm vitest run tests/unit/f3-db.test.ts
 *   pnpm vitest run                             (all Vitest tests)
 *
 * Sprint contract criteria covered:
 *   - getDb() and closeDb() are exported from src/lib/db
 *   - events table is created on first call to getDb()
 *   - identity_mappings table is created on first call to getDb()
 *   - An event row can be inserted and queried back with all fields intact
 *   - An event with a null device_id (user-only) is accepted
 *   - All four required indexes on events exist (event_name, device_id, user_id, timestamp)
 *   - An identity mapping can be inserted and queried back with all fields
 *   - device_id uniqueness is enforced in identity_mappings (PRIMARY KEY constraint)
 *   - Multiple devices can map to the same user_id (many-to-one allowed)
 *   - idx_identity_mappings_user_id index exists for reverse lookup
 *   - getDb() returns the same instance for the same path (singleton per path)
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// These imports will fail until src/lib/db.ts is implemented — that is correct.
import { closeDb, getDb } from "@/lib/db";

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Creates a unique temp file path inside a temp directory. */
function makeTempDbPath(): string {
  const dir = mkdtempSync(join(tmpdir(), "minipanel-f3-"));
  return join(dir, "test.db");
}

// Represent the DB instance using the return type of getDb so we don't import
// better-sqlite3 directly (it may not be installed during test authoring).
type DbInstance = ReturnType<typeof getDb>;

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("db module", () => {
  let dbPath: string;
  let db: DbInstance;

  beforeEach(() => {
    dbPath = makeTempDbPath();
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

  // ── Schema: tables ──────────────────────────────────────────────────────────

  describe("schema initialisation — tables", () => {
    it("creates the events table on first getDb() call", () => {
      const row = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'events'"
        )
        .get() as { name: string } | undefined;

      expect(row?.name).toBe("events");
    });

    it("creates the identity_mappings table on first getDb() call", () => {
      const row = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'identity_mappings'"
        )
        .get() as { name: string } | undefined;

      expect(row?.name).toBe("identity_mappings");
    });
  });

  // ── Schema: indexes ─────────────────────────────────────────────────────────

  describe("schema initialisation — indexes", () => {
    it("creates idx_events_event_name on the events table", () => {
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'events'"
        )
        .all() as Array<{ name: string }>;

      expect(indexes.map((r) => r.name)).toContain("idx_events_event_name");
    });

    it("creates idx_events_device_id on the events table", () => {
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'events'"
        )
        .all() as Array<{ name: string }>;

      expect(indexes.map((r) => r.name)).toContain("idx_events_device_id");
    });

    it("creates idx_events_user_id on the events table", () => {
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'events'"
        )
        .all() as Array<{ name: string }>;

      expect(indexes.map((r) => r.name)).toContain("idx_events_user_id");
    });

    it("creates idx_events_timestamp on the events table", () => {
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'events'"
        )
        .all() as Array<{ name: string }>;

      expect(indexes.map((r) => r.name)).toContain("idx_events_timestamp");
    });

    it("creates idx_identity_mappings_user_id on the identity_mappings table", () => {
      const indexes = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'identity_mappings'"
        )
        .all() as Array<{ name: string }>;

      expect(indexes.map((r) => r.name)).toContain(
        "idx_identity_mappings_user_id"
      );
    });
  });

  // ── Events table ────────────────────────────────────────────────────────────

  describe("events table — insert and query", () => {
    it("inserts and retrieves an event with all fields intact", () => {
      db.prepare(
        `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        "evt-001",
        "Page Viewed",
        "device-abc",
        null,
        JSON.stringify({ page: "/home", duration: 42, active: true }),
        "2026-04-14T10:00:00.000Z"
      );

      const row = db
        .prepare("SELECT * FROM events WHERE id = ?")
        .get("evt-001") as {
        id: string;
        event_name: string;
        device_id: string | null;
        user_id: string | null;
        properties: string;
        timestamp: string;
      } | undefined;

      expect(row?.id).toBe("evt-001");
      expect(row?.event_name).toBe("Page Viewed");
      expect(row?.device_id).toBe("device-abc");
      expect(row?.user_id).toBeNull();
      expect(row?.timestamp).toBe("2026-04-14T10:00:00.000Z");

      const props = JSON.parse(row?.properties ?? "{}") as Record<
        string,
        unknown
      >;
      expect(props.page).toBe("/home");
      expect(props.duration).toBe(42);
      expect(props.active).toBe(true);
    });

    it("accepts an event with null device_id (user-only event)", () => {
      db.prepare(
        `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        "evt-002",
        "Button Clicked",
        null,
        "user-xyz",
        "{}",
        "2026-04-14T11:00:00.000Z"
      );

      const row = db
        .prepare("SELECT device_id, user_id FROM events WHERE id = ?")
        .get("evt-002") as { device_id: string | null; user_id: string } | undefined;

      expect(row?.device_id).toBeNull();
      expect(row?.user_id).toBe("user-xyz");
    });

    it("returns events in reverse chronological order when queried by timestamp DESC", () => {
      const rows = [
        ["evt-t1", "Page Viewed", "d1", null, "{}", "2026-04-14T08:00:00.000Z"],
        ["evt-t2", "Page Viewed", "d1", null, "{}", "2026-04-14T09:00:00.000Z"],
        ["evt-t3", "Page Viewed", "d1", null, "{}", "2026-04-14T10:00:00.000Z"],
      ] as const;

      for (const r of rows) {
        db.prepare(
          "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(...r);
      }

      const result = db
        .prepare("SELECT id FROM events ORDER BY timestamp DESC")
        .all() as Array<{ id: string }>;

      expect(result[0].id).toBe("evt-t3");
      expect(result[1].id).toBe("evt-t2");
      expect(result[2].id).toBe("evt-t1");
    });
  });

  // ── Identity mappings table ──────────────────────────────────────────────────

  describe("identity_mappings table — insert and query", () => {
    it("inserts and retrieves a mapping with all fields intact", () => {
      db.prepare(
        "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
      ).run("device-A", "user-1", "2026-04-14T09:00:00.000Z");

      const row = db
        .prepare(
          "SELECT * FROM identity_mappings WHERE device_id = ?"
        )
        .get("device-A") as {
        device_id: string;
        user_id: string;
        created_at: string;
      } | undefined;

      expect(row?.device_id).toBe("device-A");
      expect(row?.user_id).toBe("user-1");
      expect(row?.created_at).toBe("2026-04-14T09:00:00.000Z");
    });

    it("enforces device_id uniqueness — inserting the same device a second time throws", () => {
      db.prepare(
        "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
      ).run("device-A", "user-1", "2026-04-14T09:00:00.000Z");

      expect(() => {
        db.prepare(
          "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
        ).run("device-A", "user-2", "2026-04-14T09:01:00.000Z");
      }).toThrow();
    });

    it("original mapping is unchanged after a rejected duplicate insert attempt", () => {
      db.prepare(
        "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
      ).run("device-A", "user-1", "2026-04-14T09:00:00.000Z");

      try {
        db.prepare(
          "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
        ).run("device-A", "user-2", "2026-04-14T09:01:00.000Z");
      } catch {
        // expected
      }

      const row = db
        .prepare("SELECT user_id FROM identity_mappings WHERE device_id = ?")
        .get("device-A") as { user_id: string } | undefined;

      expect(row?.user_id).toBe("user-1");
    });

    it("allows multiple devices to map to the same user_id", () => {
      db.prepare(
        "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
      ).run("device-A", "user-1", "2026-04-14T09:00:00.000Z");
      db.prepare(
        "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
      ).run("device-B", "user-1", "2026-04-14T09:00:01.000Z");

      const rows = db
        .prepare(
          "SELECT device_id FROM identity_mappings WHERE user_id = ?"
        )
        .all("user-1") as Array<{ device_id: string }>;

      expect(rows).toHaveLength(2);
      const deviceIds = rows.map((r) => r.device_id);
      expect(deviceIds).toContain("device-A");
      expect(deviceIds).toContain("device-B");
    });
  });

  // ── Singleton behaviour ──────────────────────────────────────────────────────

  describe("getDb singleton", () => {
    it("returns the same Database instance on repeated calls with the same path", () => {
      const db2 = getDb(dbPath);
      expect(db2).toBe(db);
    });

    it("returns a fresh instance after closeDb() is called for the path", () => {
      closeDb(dbPath);
      const fresh = getDb(dbPath);
      // It must be a valid, open connection — tables should be present
      const row = fresh
        .prepare(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'events'"
        )
        .get() as { name: string } | undefined;
      expect(row?.name).toBe("events");
      // Re-assign so afterEach closeDb() call works correctly
      db = fresh;
    });
  });

  // ── WAL mode ─────────────────────────────────────────────────────────────────

  describe("WAL journal mode", () => {
    it("enables WAL journal mode on the database connection", () => {
      const result = db.pragma("journal_mode") as Array<{ journal_mode: string }>;
      expect(result[0].journal_mode).toBe("wal");
    });
  });

  // ── NOT NULL constraints — events ─────────────────────────────────────────────

  describe("events table — NOT NULL constraints", () => {
    it("rejects an insert with NULL event_name", () => {
      expect(() => {
        db.prepare(
          "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(
          "evt-null-name",
          null,
          "device-x",
          null,
          "{}",
          "2026-04-14T12:00:00.000Z"
        );
      }).toThrow();
    });

    it("rejects an insert with NULL properties", () => {
      expect(() => {
        db.prepare(
          "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(
          "evt-null-props",
          "Page Viewed",
          "device-x",
          null,
          null,
          "2026-04-14T12:00:00.000Z"
        );
      }).toThrow();
    });

    it("rejects an insert with NULL timestamp", () => {
      expect(() => {
        db.prepare(
          "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(
          "evt-null-ts",
          "Page Viewed",
          "device-x",
          null,
          "{}",
          null
        );
      }).toThrow();
    });

    it("enforces PRIMARY KEY uniqueness on events.id — duplicate id throws", () => {
      db.prepare(
        "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
      ).run("evt-dupe", "Page Viewed", "device-x", null, "{}", "2026-04-14T12:00:00.000Z");

      expect(() => {
        db.prepare(
          "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
        ).run("evt-dupe", "Button Clicked", "device-x", null, "{}", "2026-04-14T12:01:00.000Z");
      }).toThrow();
    });
  });

  // ── NOT NULL constraints — identity_mappings ──────────────────────────────────

  describe("identity_mappings table — NOT NULL constraints", () => {
    it("rejects an insert with NULL user_id", () => {
      expect(() => {
        db.prepare(
          "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
        ).run("device-null-user", null, "2026-04-14T09:00:00.000Z");
      }).toThrow();
    });

    it("rejects an insert with NULL created_at", () => {
      expect(() => {
        db.prepare(
          "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)"
        ).run("device-null-ts", "user-valid", null);
      }).toThrow();
    });
  });

  // ── Filtering queries ─────────────────────────────────────────────────────────

  describe("events table — filtering queries", () => {
    beforeEach(() => {
      const rows = [
        ["evt-f1", "Page Viewed",    "device-1", null,     "{}", "2026-04-14T10:00:00.000Z"],
        ["evt-f2", "Page Viewed",    "device-2", null,     "{}", "2026-04-14T10:01:00.000Z"],
        ["evt-f3", "Button Clicked", "device-1", null,     "{}", "2026-04-14T10:02:00.000Z"],
        ["evt-f4", "Signup Started", null,        "user-A", "{}", "2026-04-14T10:03:00.000Z"],
        ["evt-f5", "Button Clicked", "device-3",  "user-B", "{}", "2026-04-14T10:04:00.000Z"],
      ] as const;
      for (const r of rows) {
        db.prepare(
          "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(...r);
      }
    });

    it("filters events by event_name and returns only matching rows", () => {
      const results = db
        .prepare("SELECT id FROM events WHERE event_name = ?")
        .all("Page Viewed") as Array<{ id: string }>;
      expect(results).toHaveLength(2);
      const ids = results.map((r) => r.id);
      expect(ids).toContain("evt-f1");
      expect(ids).toContain("evt-f2");
    });

    it("filters events by device_id and returns only that device's events", () => {
      const results = db
        .prepare("SELECT id FROM events WHERE device_id = ?")
        .all("device-1") as Array<{ id: string }>;
      expect(results).toHaveLength(2);
      const ids = results.map((r) => r.id);
      expect(ids).toContain("evt-f1");
      expect(ids).toContain("evt-f3");
    });

    it("filters events by user_id and returns only that user's events", () => {
      const results = db
        .prepare("SELECT id FROM events WHERE user_id = ?")
        .all("user-A") as Array<{ id: string }>;
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe("evt-f4");
    });

    it("returns an empty result set for a non-existent event_name", () => {
      const results = db
        .prepare("SELECT id FROM events WHERE event_name = ?")
        .all("Non-existent Event") as Array<{ id: string }>;
      expect(results).toHaveLength(0);
    });

    it("counts events matching a given event_name", () => {
      const result = db
        .prepare("SELECT COUNT(*) as cnt FROM events WHERE event_name = ?")
        .get("Button Clicked") as { cnt: number };
      expect(result.cnt).toBe(2);
    });

    it("supports pagination via LIMIT and OFFSET", () => {
      // Insert a 6th event so we have 3 × Page Viewed total
      db.prepare(
        "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)"
      ).run("evt-f6", "Page Viewed", "device-4", null, "{}", "2026-04-14T10:05:00.000Z");

      const page1 = db
        .prepare("SELECT id FROM events WHERE event_name = ? ORDER BY timestamp ASC LIMIT 2 OFFSET 0")
        .all("Page Viewed") as Array<{ id: string }>;
      const page2 = db
        .prepare("SELECT id FROM events WHERE event_name = ? ORDER BY timestamp ASC LIMIT 2 OFFSET 2")
        .all("Page Viewed") as Array<{ id: string }>;

      expect(page1).toHaveLength(2);
      expect(page2).toHaveLength(1);
      // Pages must not overlap
      const p1Ids = page1.map((r) => r.id);
      const p2Ids = page2.map((r) => r.id);
      const overlap = p1Ids.filter((id) => p2Ids.includes(id));
      expect(overlap).toHaveLength(0);
    });
  });
});
