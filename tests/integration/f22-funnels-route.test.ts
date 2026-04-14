/**
 * F22 — Integration tests for POST /api/funnels route handler.
 *
 * Covers the sprint contract criteria from features/F22-plan.md:
 *   - POST with 3 valid steps → 200, body has `steps` array and `overallConversion` number
 *   - POST with 1 step → 400, body has `error`
 *   - POST with 6 steps → 400, body has `error`
 *   - POST with missing date range → 400, body has `error`
 *   - Response `steps` array has length equal to number of steps in request
 *   - Each step object has keys stepNumber, eventName, count, conversionFromPrevious, conversionFromFirst
 *   - Step 1 `conversionFromPrevious` is 100
 *   - Step counts are monotonically non-increasing (each count ≤ previous count)
 *   - Step order is respected by timestamp (step 2 must occur after step 1 per user)
 *   - Cross-device identity resolution (two devices → same user counts as one person)
 *   - Overall conversion equals conversionFromFirst of the last step
 *   - Exactly 2 steps (minimum) → 200
 *   - Exactly 5 steps (maximum) → 200
 *
 * Pattern: mock @/lib/db so the route gets an isolated temp DB.
 * The route handler is imported directly — no server startup required.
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
import { POST } from "@/app/api/funnels/route";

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
  return join(tmpdir(), `minipanel-f22-${randomBytes(8).toString("hex")}.db`);
}

let counter = 0;

function insertEvent(
  db: Database.Database,
  opts: {
    eventName: string;
    deviceId?: string | null;
    userId?: string | null;
    timestamp: string;
  },
): void {
  db.prepare(
    `INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(
    `evt-${++counter}`,
    opts.eventName,
    opts.deviceId ?? null,
    opts.userId ?? null,
    "{}",
    opts.timestamp,
  );
}

function insertMapping(db: Database.Database, deviceId: string, userId: string): void {
  db.prepare(
    "INSERT OR IGNORE INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
  ).run(deviceId, userId, new Date().toISOString());
}

function makePostRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/funnels", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

type FunnelStepShape = {
  stepNumber: number;
  eventName: string;
  count: number;
  conversionFromPrevious: number;
  conversionFromFirst: number;
};

type FunnelResponseShape = {
  steps: FunnelStepShape[];
  overallConversion: number;
};

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe("POST /api/funnels — integration (HTTP contract verification)", () => {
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
  // Validation: reject too few steps
  // -------------------------------------------------------------------------

  // HTTP check: POST with 1 step → 400 with error
  it("returns 400 with error when steps array has only 1 element (below minimum of 2)", async () => {
    const res = await POST(makePostRequest({
      steps: ["Page Viewed"],
      startDate: "2026-03-15",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(400);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // HTTP check: POST with 6 steps → 400 with error
  it("returns 400 with error when steps array has 6 elements (above maximum of 5)", async () => {
    const res = await POST(makePostRequest({
      steps: ["A", "B", "C", "D", "E", "F"],
      startDate: "2026-03-15",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(400);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // Validation: reject missing date range
  // -------------------------------------------------------------------------

  // HTTP check: POST with steps but no startDate/endDate → 400 with error
  it("returns 400 with error when startDate and endDate are missing", async () => {
    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
    }));

    expect(res.status).toBe(400);
    const body = await res.json() as Record<string, unknown>;
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });

  // -------------------------------------------------------------------------
  // Minimum and maximum valid step counts accepted
  // -------------------------------------------------------------------------

  // HTTP check: POST with exactly 2 steps (minimum) → 200
  it("returns 200 for a valid 2-step funnel (minimum steps)", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
  });

  // HTTP check: POST with exactly 5 steps (maximum) → 200
  it("returns 200 for a valid 5-step funnel (maximum steps)", async () => {
    insertEvent(db, { eventName: "Step1", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Step2", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });
    insertEvent(db, { eventName: "Step3", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });
    insertEvent(db, { eventName: "Step4", deviceId: "dev-1", timestamp: "2026-04-01T13:00:00.000Z" });
    insertEvent(db, { eventName: "Step5", deviceId: "dev-1", timestamp: "2026-04-01T14:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Step1", "Step2", "Step3", "Step4", "Step5"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
  });

  // -------------------------------------------------------------------------
  // Response structure
  // -------------------------------------------------------------------------

  // HTTP check: POST valid 3-step → 200 with `steps` array and `overallConversion` number
  it("returns 200 with top-level steps array and overallConversion number for a valid 3-step funnel", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Completed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started", "Signup Completed"],
      startDate: "2026-03-15",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as Record<string, unknown>;
    expect(Array.isArray(body.steps)).toBe(true);
    expect(typeof body.overallConversion).toBe("number");
  });

  // HTTP check: response `steps` array has length equal to the number of steps in the request
  it("returns steps array with length equal to the number of requested funnel steps", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Completed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started", "Signup Completed"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    const body = await res.json() as FunnelResponseShape;
    expect(body.steps).toHaveLength(3);
  });

  // HTTP check: each step object contains keys stepNumber, eventName, count, conversionFromPrevious, conversionFromFirst
  it("returns each step with required keys: stepNumber, eventName, count, conversionFromPrevious, conversionFromFirst", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    const body = await res.json() as FunnelResponseShape;
    expect(body.steps.length).toBeGreaterThan(0);

    for (const step of body.steps) {
      expect(typeof step.stepNumber).toBe("number");
      expect(typeof step.eventName).toBe("string");
      expect(typeof step.count).toBe("number");
      expect(typeof step.conversionFromPrevious).toBe("number");
      expect(typeof step.conversionFromFirst).toBe("number");
    }
  });

  // HTTP check: step 1 conversionFromPrevious is 100
  it("sets step 1 conversionFromPrevious to 100 (the entry point)", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    const body = await res.json() as FunnelResponseShape;
    const step1 = body.steps.find((s) => s.stepNumber === 1);
    expect(step1).toBeDefined();
    expect(step1!.conversionFromPrevious).toBe(100);
  });

  // HTTP check: stepNumber values correspond to their order in the funnel
  it("assigns stepNumber values 1 through N in order", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Completed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started", "Signup Completed"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    const body = await res.json() as FunnelResponseShape;
    const stepNumbers = body.steps.map((s) => s.stepNumber);
    expect(stepNumbers).toEqual([1, 2, 3]);
  });

  // HTTP check: eventName fields match the requested steps in order
  it("returns eventName fields matching the requested funnel steps in order", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    const body = await res.json() as FunnelResponseShape;
    expect(body.steps[0].eventName).toBe("Page Viewed");
    expect(body.steps[1].eventName).toBe("Signup Started");
  });

  // -------------------------------------------------------------------------
  // Monotonically non-increasing step counts
  // -------------------------------------------------------------------------

  // HTTP check: step counts are monotonically non-increasing (each count ≤ previous count)
  it("returns step counts that are monotonically non-increasing across all steps", async () => {
    // User 1: completes all 3 steps in order
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Completed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    // User 2: completes only steps 1 and 2
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-2", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-2", timestamp: "2026-04-01T11:00:00.000Z" });

    // User 3: completes only step 1
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-3", timestamp: "2026-04-01T10:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started", "Signup Completed"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;
    expect(body.steps).toHaveLength(3);

    const counts = body.steps.map((s) => s.count);
    // counts[0] = 3, counts[1] = 2, counts[2] = 1 — each ≤ the previous
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeLessThanOrEqual(counts[i - 1]);
    }

    // Spot-check: step 1 count is 3 (all users did Page Viewed)
    expect(counts[0]).toBe(3);
    // Step 2 count is 2 (two users did Signup Started after Page Viewed)
    expect(counts[1]).toBe(2);
    // Step 3 count is 1 (one user did Signup Completed after Signup Started)
    expect(counts[2]).toBe(1);
  });

  // -------------------------------------------------------------------------
  // Step order respected by timestamp
  // -------------------------------------------------------------------------

  // Acceptance criterion: step 2 must occur AFTER step 1 for the same user
  it("does not count a user at step 2 if they performed step 2 before step 1 (timestamp order enforced)", async () => {
    // User A: correct order — step1 then step2
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-A", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-A", timestamp: "2026-04-01T11:00:00.000Z" });

    // User B: wrong order — step2 BEFORE step1 (so should NOT count at step 2)
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-B", timestamp: "2026-04-01T09:00:00.000Z" });
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-B", timestamp: "2026-04-01T10:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;

    // Both users performed step 1 (Page Viewed), so count[0] = 2
    expect(body.steps[0].count).toBe(2);
    // Only user A performed step 2 after step 1, so count[1] = 1
    expect(body.steps[1].count).toBe(1);
  });

  // -------------------------------------------------------------------------
  // Identity resolution: cross-device users count as one person
  // -------------------------------------------------------------------------

  // Acceptance criterion: cross-device users (device-A + device-B → user-1) count as one funnel entrant
  it("counts a cross-device user as one person when both devices are mapped to the same user identity", async () => {
    // Map device-A and device-B to the same user
    insertMapping(db, "dev-A", "user-1");
    insertMapping(db, "dev-B", "user-1");

    // device-A performs step 1, device-B performs step 2 (after step 1 timestamp)
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-A", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-B", timestamp: "2026-04-01T11:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;

    // Only one resolved identity (user-1) — step 1 count = 1
    expect(body.steps[0].count).toBe(1);
    // That same user completed step 2 across devices — step 2 count = 1
    expect(body.steps[1].count).toBe(1);
    // 100% conversion since the same user did both steps
    expect(body.steps[1].conversionFromPrevious).toBe(100);
  });

  // -------------------------------------------------------------------------
  // Overall conversion
  // -------------------------------------------------------------------------

  // Acceptance criterion: overallConversion equals conversionFromFirst of the last step
  it("overallConversion equals conversionFromFirst of the last step", async () => {
    // User 1: completes all 3 steps
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Completed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    // User 2: completes only step 1
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-2", timestamp: "2026-04-01T10:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started", "Signup Completed"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;

    const lastStep = body.steps[body.steps.length - 1];
    expect(body.overallConversion).toBe(lastStep.conversionFromFirst);
  });

  // Acceptance criterion: overallConversion is a number between 0 and 100
  it("overallConversion is a number between 0 and 100 inclusive", async () => {
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Signup Started", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;
    expect(body.overallConversion).toBeGreaterThanOrEqual(0);
    expect(body.overallConversion).toBeLessThanOrEqual(100);
  });

  // -------------------------------------------------------------------------
  // Conversion rates between consecutive step pairs
  // -------------------------------------------------------------------------

  // Acceptance criterion: conversion rates between consecutive steps are correct
  it("computes correct step-to-step conversion rates", async () => {
    // 4 users do step 1, 2 progress to step 2, 1 progresses to step 3
    for (let i = 1; i <= 4; i++) {
      insertEvent(db, { eventName: "Page Viewed", deviceId: `dev-${i}`, timestamp: "2026-04-01T10:00:00.000Z" });
    }
    for (let i = 1; i <= 2; i++) {
      insertEvent(db, { eventName: "Signup Started", deviceId: `dev-${i}`, timestamp: "2026-04-01T11:00:00.000Z" });
    }
    insertEvent(db, { eventName: "Signup Completed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started", "Signup Completed"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;

    expect(body.steps[0].count).toBe(4);
    expect(body.steps[1].count).toBe(2);
    expect(body.steps[2].count).toBe(1);

    // step1 conversionFromPrevious = 100 (entry point)
    expect(body.steps[0].conversionFromPrevious).toBe(100);
    // step2 conversionFromPrevious = 2/4 * 100 = 50
    expect(body.steps[1].conversionFromPrevious).toBe(50);
    // step3 conversionFromPrevious = 1/2 * 100 = 50
    expect(body.steps[2].conversionFromPrevious).toBe(50);

    // step1 conversionFromFirst = 100
    expect(body.steps[0].conversionFromFirst).toBe(100);
    // step2 conversionFromFirst = 2/4 * 100 = 50
    expect(body.steps[1].conversionFromFirst).toBe(50);
    // step3 conversionFromFirst = 1/4 * 100 = 25
    expect(body.steps[2].conversionFromFirst).toBe(25);

    // overallConversion = conversionFromFirst of last step = 25
    expect(body.overallConversion).toBe(25);
  });

  // -------------------------------------------------------------------------
  // Step 1 count reflects unique resolved users who performed that event
  // -------------------------------------------------------------------------

  // Acceptance criterion: step 1 count = unique resolved users who did step 1 within date range
  it("step 1 count reflects unique resolved users who performed that event (not raw event count)", async () => {
    // One user does step 1 THREE times (duplicate events) — should count as 1 unique user
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T10:00:00.000Z" });
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T11:00:00.000Z" });
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-1", timestamp: "2026-04-01T12:00:00.000Z" });

    // A second distinct user does step 1 once
    insertEvent(db, { eventName: "Page Viewed", deviceId: "dev-2", timestamp: "2026-04-01T10:00:00.000Z" });

    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;

    // 4 total events but only 2 unique users/devices → step 1 count should be 2
    expect(body.steps[0].count).toBe(2);
  });

  // -------------------------------------------------------------------------
  // Empty funnel: no users performed step 1
  // -------------------------------------------------------------------------

  it("returns 200 with zero counts when no events match step 1 in the date range", async () => {
    const res = await POST(makePostRequest({
      steps: ["Page Viewed", "Signup Started"],
      startDate: "2026-04-01",
      endDate: "2026-04-14",
    }));

    expect(res.status).toBe(200);
    const body = await res.json() as FunnelResponseShape;
    expect(body.steps[0].count).toBe(0);
    expect(body.steps[1].count).toBe(0);
    expect(body.overallConversion).toBe(0);
  });
});
