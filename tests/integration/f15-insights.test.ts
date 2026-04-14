/**
 * F15 — Integration tests for the Insights page and its API dependencies.
 *
 * Covers the "Integration gaps" from features/F15-tests-1.md:
 *   - GET /insights returns 200 with data-testid="page-insights" in the HTML
 *   - GET /insights contains "Select an event" in the HTML
 *   - GET /api/events/names returns { names: [...] }
 *   - GET /api/trends?eventName=...&measure=total_events&granularity=daily returns { series: [...] }
 *
 * Pattern: mock @/lib/db with an isolated temp DB so tests are hermetic.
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
import { GET as getNamesRoute } from "@/app/api/events/names/route";
import { GET as getTrendsRoute } from "@/app/api/trends/route";

// ---------------------------------------------------------------------------
// Helpers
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
`;

function uniqueDbPath(): string {
  return join(tmpdir(), `minipanel-f15-int-${randomBytes(8).toString("hex")}.db`);
}

function makeGetRequest(path: string, params: Record<string, string> = {}): Request {
  const url = new URL(`http://localhost:3000${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return new Request(url.toString(), { method: "GET" });
}

function insertEvent(
  db: Database.Database,
  opts: { id: string; eventName: string; deviceId?: string | null; timestamp: string },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(opts.id, opts.eventName, opts.deviceId ?? null, null, "{}", opts.timestamp);
}

// ---------------------------------------------------------------------------
// Shared setup / teardown
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// 1. Insights page HTML — verified via renderToStaticMarkup (no server needed)
// ---------------------------------------------------------------------------

describe("GET /insights — page HTML contract", () => {
  /**
   * These checks verify the same HTML that the dev server would serve.
   * We use React's server renderer directly to avoid needing a running process.
   */
  it('rendered HTML contains data-testid="page-insights"', async () => {
    const { default: React } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: InsightsPage } = await import("@/app/insights/page");

    const html = renderToStaticMarkup(React.createElement(InsightsPage));
    expect(html).toContain('data-testid="page-insights"');
  });

  it('rendered HTML contains "Select an event" empty-state prompt', async () => {
    const { default: React } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { default: InsightsPage } = await import("@/app/insights/page");

    const html = renderToStaticMarkup(React.createElement(InsightsPage));
    expect(html.toLowerCase()).toContain("select an event");
  });
});

// ---------------------------------------------------------------------------
// 2. GET /api/events/names returns { names: [...] }
// ---------------------------------------------------------------------------

describe("GET /api/events/names — JSON contract", () => {
  it("returns 200 with a top-level names array", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-04-01T12:00:00.000Z" });
    insertEvent(db, { id: "e2", eventName: "Signup Completed", timestamp: "2026-04-01T13:00:00.000Z" });

    const res = await getNamesRoute(makeGetRequest("/api/events/names"));

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.names)).toBe(true);
    expect((body.names as string[]).length).toBeGreaterThanOrEqual(2);
  });

  it("returns an empty names array when the events table is empty", async () => {
    const res = await getNamesRoute(makeGetRequest("/api/events/names"));

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.names)).toBe(true);
    expect((body.names as string[]).length).toBe(0);
  });

  it("names array contains the inserted event name", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await getNamesRoute(makeGetRequest("/api/events/names"));
    const body = await res.json() as { names: string[] };
    expect(body.names).toContain("Page Viewed");
  });
});

// ---------------------------------------------------------------------------
// 3. GET /api/trends returns { series: [...] } (dependency regression)
// ---------------------------------------------------------------------------

describe("GET /api/trends — JSON contract (F15 dependency)", () => {
  it("returns 200 with a top-level series array for a known eventName", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await getTrendsRoute(
      makeGetRequest("/api/trends", {
        eventName: "Page Viewed",
        measure: "total_events",
        granularity: "daily",
        startDate: "2026-04-01",
        endDate: "2026-04-01",
      }),
    );

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.series)).toBe(true);
    expect((body.series as unknown[]).length).toBeGreaterThan(0);
  });

  it("series[0] has a data array with date and value keys", async () => {
    insertEvent(db, { id: "e1", eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await getTrendsRoute(
      makeGetRequest("/api/trends", {
        eventName: "Page Viewed",
        measure: "total_events",
        granularity: "daily",
        startDate: "2026-04-01",
        endDate: "2026-04-01",
      }),
    );

    const body = await res.json() as { series: Array<{ data: Array<{ date: string; value: number }> }> };
    const data = body.series[0].data;
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(typeof data[0].date).toBe("string");
    expect(typeof data[0].value).toBe("number");
  });
});
