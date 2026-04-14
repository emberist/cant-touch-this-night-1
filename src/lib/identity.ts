/**
 * Identity resolution engine for MiniPanel.
 *
 * Provides three core operations:
 *   - createMapping: create a permanent device→user link with retroactive attribution
 *   - resolveUserId: determine the effective user identity for an event
 *   - getIdentityCluster: get all device identities linked to a user
 */

import type Database from "better-sqlite3";
import { getDb } from "@/lib/db";

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

export type CreateMappingResult =
  | { status: "created"; retroactiveCount: number }
  | { status: "noop" }
  | { status: "conflict" };

// ---------------------------------------------------------------------------
// createMapping
// ---------------------------------------------------------------------------

/**
 * Creates a permanent device→user identity mapping.
 *
 * - If the device is already mapped to the SAME user: returns `{ status: 'noop' }`.
 * - If the device is already mapped to a DIFFERENT user: returns `{ status: 'conflict' }`.
 *   The original mapping is preserved unchanged.
 * - If no mapping exists: inserts the mapping and retroactively updates all
 *   anonymous events (user_id IS NULL) for this device to carry the new userId.
 *   Both operations run inside a single SQLite transaction.
 */
export function createMapping(
  deviceId: string,
  userId: string,
  db: Database.Database = getDb(),
): CreateMappingResult {
  // Check for an existing mapping for this device.
  const existing = db
    .prepare<[string], { user_id: string }>(
      "SELECT user_id FROM identity_mappings WHERE device_id = ?",
    )
    .get(deviceId);

  if (existing) {
    if (existing.user_id === userId) {
      return { status: "noop" };
    }
    return { status: "conflict" };
  }

  // No existing mapping — insert and retroactively attribute in one transaction.
  let retroactiveCount = 0;

  const doInsert = db.transaction(() => {
    db.prepare(
      "INSERT INTO identity_mappings (device_id, user_id, created_at) VALUES (?, ?, ?)",
    ).run(deviceId, userId, new Date().toISOString());

    const updateResult = db
      .prepare(
        "UPDATE events SET user_id = ? WHERE device_id = ? AND user_id IS NULL",
      )
      .run(userId, deviceId);

    retroactiveCount = updateResult.changes;
  });

  doInsert();

  return { status: "created", retroactiveCount };
}

// ---------------------------------------------------------------------------
// resolveUserId
// ---------------------------------------------------------------------------

/**
 * Returns the effective user identity for an event.
 *
 * Resolution order:
 * 1. If `userId` is provided (non-null), return it directly.
 * 2. If `deviceId` is provided, look up the identity mapping; return the
 *    mapped user if one exists, otherwise null.
 * 3. If both are null, return null.
 */
export function resolveUserId(
  deviceId: string | null,
  userId: string | null,
  db: Database.Database = getDb(),
): string | null {
  if (userId !== null) {
    return userId;
  }

  if (deviceId !== null) {
    const row = db
      .prepare<[string], { user_id: string }>(
        "SELECT user_id FROM identity_mappings WHERE device_id = ?",
      )
      .get(deviceId);

    return row ? row.user_id : null;
  }

  return null;
}

// ---------------------------------------------------------------------------
// getIdentityCluster
// ---------------------------------------------------------------------------

/**
 * Returns all device identities linked to the given user identity.
 * Returns an empty array if no mappings exist for this user.
 */
export function getIdentityCluster(
  userId: string,
  db: Database.Database = getDb(),
): string[] {
  const rows = db
    .prepare<[string], { device_id: string }>(
      "SELECT device_id FROM identity_mappings WHERE user_id = ?",
    )
    .all(userId);

  return rows.map((r) => r.device_id);
}
