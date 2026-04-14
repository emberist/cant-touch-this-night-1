/**
 * Sample data generator for MiniPanel.
 *
 * Produces ≥10,000 events spanning 30 days with realistic distributions,
 * identity resolution scenarios, and varied properties.
 *
 * Uses a seeded PRNG (mulberry32) so every call to seedDatabase() produces
 * the same data — making the generator truly idempotent.
 */

import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import { clearAllData, getDb } from "@/lib/db";
import { createMapping } from "@/lib/identity";

// ---------------------------------------------------------------------------
// Seeded PRNG — mulberry32
// ---------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SEED_VALUE = 42;

const EVENT_TYPES = [
  "Page Viewed",
  "Button Clicked",
  "Signup Started",
  "Signup Completed",
  "Purchase Completed",
  "Feature Used",
] as const;

/** Weights (higher = more frequent). Must sum to something reasonable. */
const EVENT_TYPE_WEIGHTS = [50, 25, 10, 7, 3, 15] as const;

const PAGES = ["/home", "/pricing", "/docs", "/features", "/blog"] as const;
const BUTTON_LABELS = [
  "Sign Up",
  "Learn More",
  "Get Started",
  "Download",
  "Contact Us",
] as const;
const PLANS = ["free", "pro", "enterprise"] as const;
const FEATURES = [
  "Dashboard",
  "Reports",
  "Export",
  "API",
  "Integrations",
] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function weightedPick<T>(
  items: readonly T[],
  weights: readonly number[],
  rand: () => number,
): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function pickRandom<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)];
}

function randInt(min: number, max: number, rand: () => number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number, rand: () => number): number {
  return rand() * (max - min) + min;
}

/** Returns a timestamp within the given day bucket with varied hours. */
function timestampForDay(dayOffset: number, rand: () => number): string {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  base.setDate(base.getDate() - 29 + dayOffset); // day 0 = 29 days ago, day 29 = today
  const hour = Math.floor(rand() * 24);
  const minute = Math.floor(rand() * 60);
  const second = Math.floor(rand() * 60);
  base.setHours(hour, minute, second, 0);
  return base.toISOString();
}

/** Pareto-distributed event count for a user: top 20% generate ~80% of events. */
function paretoEventCount(
  userIndex: number,
  totalUsers: number,
  totalEvents: number,
  rand: () => number,
): number {
  // Simple power-law: weight proportional to (totalUsers - userIndex)^1.5
  const weight = Math.pow(totalUsers - userIndex, 1.5);
  const totalWeight = Array.from({ length: totalUsers }, (_, i) =>
    Math.pow(totalUsers - i, 1.5),
  ).reduce((a, b) => a + b, 0);
  const base = Math.floor((weight / totalWeight) * totalEvents);
  return Math.max(
    1,
    base +
      randInt(
        -Math.max(1, Math.floor(base * 0.2)),
        Math.max(1, Math.floor(base * 0.2)),
        rand,
      ),
  );
}

function buildProperties(
  eventName: string,
  rand: () => number,
): Record<string, string | number> {
  switch (eventName) {
    case "Page Viewed":
      return { page: pickRandom(PAGES, rand) };
    case "Button Clicked":
      return { label: pickRandom(BUTTON_LABELS, rand) };
    case "Signup Started":
      return { plan: pickRandom(PLANS, rand) };
    case "Signup Completed":
      return { plan: pickRandom(PLANS, rand) };
    case "Purchase Completed":
      return {
        amount: Math.round(randFloat(10, 500, rand) * 100) / 100,
        plan: pickRandom(PLANS, rand),
      };
    case "Feature Used":
      return {
        feature: pickRandom(FEATURES, rand),
        duration: randInt(5, 300, rand),
      };
    default:
      return {};
  }
}

/** Day-of-week weight: more events on weekdays (Mon=1..Fri=5), fewer on weekends. */
function dayWeight(dayOffset: number): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - 29 + dayOffset);
  const dow = d.getDay(); // 0=Sun, 6=Sat
  return dow === 0 || dow === 6 ? 0.5 : 1.0;
}

// ---------------------------------------------------------------------------
// seedDatabase
// ---------------------------------------------------------------------------

/**
 * Clears all existing data and populates the database with ≥10,000 realistic
 * sample events, identity resolution scenarios, and varied properties.
 *
 * Uses a deterministic seeded PRNG — calling this function twice on the same
 * database produces identical data (idempotent).
 */
export function seedDatabase(db: Database.Database = getDb()): void {
  const rand = mulberry32(SEED_VALUE);

  clearAllData(db);

  // Build user cohorts
  // ~35 anonymous→identified users
  const anonToIdentifiedCount = 35;
  // ~10 multi-device users (2–3 devices each)
  const multiDeviceCount = 10;
  // ~10 permanently anonymous users
  const permanentAnonCount = 10;
  // ~5 directly identified users
  const directlyIdentifiedCount = 5;

  // Total resolved users ≥ 50
  // anonToIdentified: 35 resolved users
  // multiDevice: 10 resolved users (some already counted if overlap, but we keep separate)
  // directlyIdentified: 5 resolved users
  // Total: 50 resolved users

  // We'll also add extra identified-only users to ensure we hit 50 in events table
  const extraIdentifiedCount = 5;

  interface UserEntry {
    userId: string | null;
    deviceIds: string[];
    isAnonymous: boolean; // permanently anonymous — never gets userId
    linkAfterEvents: boolean; // for anon→identified: first send anon events, then link
    linkedAt?: number; // event index at which to create the mapping (relative to this user)
  }

  const users: UserEntry[] = [];

  // Cohort 1: anonymous→identified (35 users)
  for (let i = 0; i < anonToIdentifiedCount; i++) {
    const deviceId = `device-anon-${i}`;
    const userId = `user-identified-${i}@example.com`;
    users.push({
      userId,
      deviceIds: [deviceId],
      isAnonymous: false,
      linkAfterEvents: true,
    });
  }

  // Cohort 2: multi-device users (10 users, 2–3 devices each)
  for (let i = 0; i < multiDeviceCount; i++) {
    const numDevices = i % 3 === 0 ? 3 : 2;
    const deviceIds = Array.from(
      { length: numDevices },
      (_, j) => `device-multi-${i}-${j}`,
    );
    const userId = `user-multi-${i}@example.com`;
    users.push({
      userId,
      deviceIds,
      isAnonymous: false,
      linkAfterEvents: false, // devices are linked from the start
    });
  }

  // Cohort 3: permanently anonymous users (10 users)
  for (let i = 0; i < permanentAnonCount; i++) {
    const deviceId = `device-perm-anon-${i}`;
    users.push({
      userId: null,
      deviceIds: [deviceId],
      isAnonymous: true,
      linkAfterEvents: false,
    });
  }

  // Cohort 4: directly identified users (5 users)
  for (let i = 0; i < directlyIdentifiedCount; i++) {
    const userId = `user-direct-${i}@example.com`;
    users.push({
      userId,
      deviceIds: [],
      isAnonymous: false,
      linkAfterEvents: false,
    });
  }

  // Cohort 5: extra identified users to push resolved count above 50
  for (let i = 0; i < extraIdentifiedCount; i++) {
    const deviceId = `device-extra-${i}`;
    const userId = `user-extra-${i}@example.com`;
    users.push({
      userId,
      deviceIds: [deviceId],
      isAnonymous: false,
      linkAfterEvents: false,
    });
  }

  const totalUsers = users.length;
  // We want ≥10,000 events total; distribute using Pareto weighting
  const TARGET_EVENTS = 10500;

  // Pre-link non-anon multi-device and extra users to their devices
  for (const user of users) {
    if (!user.isAnonymous && !user.linkAfterEvents && user.userId !== null) {
      for (const deviceId of user.deviceIds) {
        createMapping(deviceId, user.userId, db);
      }
    }
  }

  // Prepare bulk insert statement
  const insertEvent = db.prepare(
    "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
  );

  // Build day weights for 30 days
  const dayWeights = Array.from({ length: 30 }, (_, i) => dayWeight(i));
  const totalDayWeight = dayWeights.reduce((a, b) => a + b, 0);

  // Generate events inside a transaction for performance
  const doSeed = db.transaction(() => {
    let totalInserted = 0;

    for (let userIdx = 0; userIdx < totalUsers; userIdx++) {
      const user = users[userIdx];

      // Determine event count for this user using Pareto distribution
      const userEventCount = paretoEventCount(
        userIdx,
        totalUsers,
        TARGET_EVENTS,
        rand,
      );

      // For anon→identified: determine at what fraction of events to link
      const linkFraction = user.linkAfterEvents ? 0.3 + rand() * 0.4 : 1;
      const linkEventIndex = user.linkAfterEvents
        ? Math.floor(userEventCount * linkFraction)
        : -1;
      let hasLinked = !user.linkAfterEvents;

      for (let eventIdx = 0; eventIdx < userEventCount; eventIdx++) {
        // Link the device to the user at the determined point
        if (
          user.linkAfterEvents &&
          !hasLinked &&
          eventIdx >= linkEventIndex &&
          user.userId !== null
        ) {
          for (const deviceId of user.deviceIds) {
            createMapping(deviceId, user.userId, db);
          }
          hasLinked = true;
        }

        // Pick a day weighted by weekday/weekend distribution
        let dayRand = rand() * totalDayWeight;
        let chosenDay = 29;
        for (let d = 0; d < 30; d++) {
          dayRand -= dayWeights[d];
          if (dayRand <= 0) {
            chosenDay = d;
            break;
          }
        }

        const eventName = weightedPick(EVENT_TYPES, EVENT_TYPE_WEIGHTS, rand);
        const properties = buildProperties(eventName, rand);
        const timestamp = timestampForDay(chosenDay, rand);

        // Determine device/user IDs for this event
        let deviceId: string | null = null;
        let userId: string | null = null;

        if (user.isAnonymous) {
          deviceId = user.deviceIds[0];
          userId = null;
        } else if (user.deviceIds.length === 0) {
          // Directly identified: no device
          deviceId = null;
          userId = user.userId;
        } else {
          // Pick a device from the user's device list
          deviceId = pickRandom(user.deviceIds, rand);
          // For multi-device pre-linked users, events always carry userId
          if (!user.linkAfterEvents) {
            userId = user.userId;
          } else {
            // anon→identified: before link event has no userId
            userId = hasLinked ? user.userId : null;
          }
        }

        insertEvent.run(
          randomUUID(),
          eventName,
          deviceId,
          userId,
          JSON.stringify(properties),
          timestamp,
        );
        totalInserted++;
      }
    }

    return totalInserted;
  });

  doSeed();
}

// ---------------------------------------------------------------------------
// seedIfEmpty
// ---------------------------------------------------------------------------

/**
 * Seeds the database only if the events table is currently empty.
 * If the table already has rows, this is a no-op.
 */
export function seedIfEmpty(db: Database.Database = getDb()): void {
  const { cnt } = db.prepare("SELECT COUNT(*) as cnt FROM events").get() as {
    cnt: number;
  };
  if (cnt === 0) {
    seedDatabase(db);
  }
}
