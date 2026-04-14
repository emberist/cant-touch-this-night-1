/**
 * Unit tests verifying that F29 saved queries persist across DB close/reopen.
 *
 * Simulates an application restart by closing the DB connection and reopening
 * it at the same file path. Uses real SQLite (no mocking) — same approach as
 * src/lib/db.saved-queries.test.ts.
 *
 * F29 acceptance criterion covered:
 *   - Saved queries persist across restarts
 *   - Config JSON (including nested objects and arrays) survives close/reopen
 */
import { randomBytes } from "node:crypto";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDb, getDb } from "@/lib/db";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-f29-persist-${randomBytes(8).toString("hex")}.db`);
}

// ---------------------------------------------------------------------------
// Suite: data survives close/reopen
// ---------------------------------------------------------------------------

describe("saved_queries — persistence across DB close/reopen", () => {
  let dbPath: string;

  beforeEach(() => {
    dbPath = uniqueDbPath();
  });

  afterEach(() => {
    closeDb(dbPath);
    try {
      rmSync(dbPath, { force: true });
    } catch {
      /* ignore */
    }
  });

  it("a saved query inserted before close is still present after reopen", () => {
    // First connection — write
    const db1 = getDb(dbPath);
    db1
      .prepare(
        "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run(
        "sq-persist-1",
        "My Trends",
        "trends",
        JSON.stringify({ selectedEvent: "Page Viewed" }),
        new Date().toISOString(),
      );

    const countBefore = (
      db1
        .prepare("SELECT COUNT(*) as cnt FROM saved_queries")
        .get() as { cnt: number }
    ).cnt;
    expect(countBefore).toBe(1);

    // Simulate app shutdown
    closeDb(dbPath);

    // Simulate app restart
    const db2 = getDb(dbPath);
    const countAfter = (
      db2
        .prepare("SELECT COUNT(*) as cnt FROM saved_queries")
        .get() as { cnt: number }
    ).cnt;
    expect(countAfter).toBe(1);

    const row = db2
      .prepare("SELECT * FROM saved_queries WHERE id = ?")
      .get("sq-persist-1") as Record<string, unknown> | undefined;
    expect(row).toBeDefined();
    expect(row?.name).toBe("My Trends");
    expect(row?.type).toBe("trends");
  });

  it("multiple saved queries of different types all persist across close/reopen", () => {
    const db1 = getDb(dbPath);

    db1
      .prepare(
        "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("sq-t1", "Trends 1", "trends", "{}", "2026-04-01T00:00:00.000Z");
    db1
      .prepare(
        "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("sq-f1", "Funnel 1", "funnel", "{}", "2026-04-02T00:00:00.000Z");
    db1
      .prepare(
        "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("sq-t2", "Trends 2", "trends", "{}", "2026-04-03T00:00:00.000Z");

    closeDb(dbPath);

    const db2 = getDb(dbPath);
    const total = (
      db2.prepare("SELECT COUNT(*) as cnt FROM saved_queries").get() as { cnt: number }
    ).cnt;
    expect(total).toBe(3);

    const trendsCount = (
      db2
        .prepare("SELECT COUNT(*) as cnt FROM saved_queries WHERE type = 'trends'")
        .get() as { cnt: number }
    ).cnt;
    expect(trendsCount).toBe(2);

    const funnelCount = (
      db2
        .prepare("SELECT COUNT(*) as cnt FROM saved_queries WHERE type = 'funnel'")
        .get() as { cnt: number }
    ).cnt;
    expect(funnelCount).toBe(1);
  });

  it("complex trends config JSON survives close/reopen without corruption", () => {
    const complexConfig = {
      selectedEvent: "Purchase Completed",
      measure: "sum",
      property: "amount",
      breakdownBy: "plan",
      startDate: "2026-03-01",
      endDate: "2026-03-31",
      granularity: "daily",
      chartType: "line",
    };

    const db1 = getDb(dbPath);
    db1
      .prepare(
        "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run(
        "sq-config",
        "Complex Config",
        "trends",
        JSON.stringify(complexConfig),
        new Date().toISOString(),
      );

    closeDb(dbPath);

    const db2 = getDb(dbPath);
    const row = db2
      .prepare("SELECT config FROM saved_queries WHERE id = ?")
      .get("sq-config") as { config: string } | undefined;
    expect(row).toBeDefined();

    const parsed = JSON.parse(row!.config) as Record<string, unknown>;
    expect(parsed.selectedEvent).toBe("Purchase Completed");
    expect(parsed.measure).toBe("sum");
    expect(parsed.property).toBe("amount");
    expect(parsed.breakdownBy).toBe("plan");
    expect(parsed.chartType).toBe("line");
  });

  it("funnel config with steps array survives close/reopen intact", () => {
    const funnelConfig = {
      steps: ["Page Viewed", "Signup Started", "Signup Completed"],
      startDate: "2026-01-01",
      endDate: "2026-01-31",
    };

    const db1 = getDb(dbPath);
    db1
      .prepare(
        "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run(
        "sq-funnel",
        "Signup Funnel",
        "funnel",
        JSON.stringify(funnelConfig),
        new Date().toISOString(),
      );

    closeDb(dbPath);

    const db2 = getDb(dbPath);
    const row = db2
      .prepare("SELECT config FROM saved_queries WHERE id = ?")
      .get("sq-funnel") as { config: string } | undefined;
    expect(row).toBeDefined();

    const parsed = JSON.parse(row!.config) as { steps: string[] };
    expect(Array.isArray(parsed.steps)).toBe(true);
    expect(parsed.steps).toHaveLength(3);
    expect(parsed.steps[0]).toBe("Page Viewed");
    expect(parsed.steps[2]).toBe("Signup Completed");
  });

  it("events and identity_mappings still persist alongside saved_queries after reopen", () => {
    const db1 = getDb(dbPath);

    // Seed all three tables
    db1
      .prepare(
        "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .run("evt-1", "Page Viewed", "dev-1", null, "{}", new Date().toISOString());

    db1
      .prepare(
        "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
      )
      .run("dev-1", "user-1", new Date().toISOString());

    db1
      .prepare(
        "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("sq-1", "My Query", "trends", "{}", new Date().toISOString());

    closeDb(dbPath);

    const db2 = getDb(dbPath);
    const evtCount = (db2.prepare("SELECT COUNT(*) as cnt FROM events").get() as { cnt: number }).cnt;
    const mapCount = (db2.prepare("SELECT COUNT(*) as cnt FROM identity_mappings").get() as { cnt: number }).cnt;
    const sqCount = (db2.prepare("SELECT COUNT(*) as cnt FROM saved_queries").get() as { cnt: number }).cnt;

    expect(evtCount).toBe(1);
    expect(mapCount).toBe(1);
    expect(sqCount).toBe(1);
  });
});
