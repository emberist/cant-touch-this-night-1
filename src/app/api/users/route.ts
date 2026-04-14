import { getDb } from "@/lib/db";
import type {
  ApiErrorResponse,
  UserSearchResponse,
  UserSummary,
} from "@/lib/types";

const SEARCH_LIMIT = 20;

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const query = url.searchParams.get("query");

  if (query === null || query.trim() === "") {
    return Response.json(
      {
        error: "query parameter is required and must be a non-empty string",
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const db = getDb();
  const pattern = `%${query}%`;

  type ResultEntry = {
    userId: string | null;
    deviceId: string | null;
    eventCount: number;
    lastSeen: string;
  };

  const results = new Map<string, ResultEntry>();

  // 1. Direct user_id matches in events
  const userRows = db
    .prepare<
      [string],
      { user_id: string; eventCount: number; lastSeen: string }
    >(
      `SELECT user_id, COUNT(*) as eventCount, MAX(timestamp) as lastSeen
       FROM events
       WHERE user_id IS NOT NULL AND user_id LIKE ?
       GROUP BY user_id`,
    )
    .all(pattern);

  for (const row of userRows) {
    results.set(`user:${row.user_id}`, {
      userId: row.user_id,
      deviceId: null,
      eventCount: row.eventCount,
      lastSeen: row.lastSeen,
    });
  }

  // 2. Device matches in identity_mappings (resolved to user)
  const deviceMappingRows = db
    .prepare<[string], { device_id: string; user_id: string }>(
      "SELECT device_id, user_id FROM identity_mappings WHERE device_id LIKE ?",
    )
    .all(pattern);

  for (const row of deviceMappingRows) {
    const key = `user:${row.user_id}`;
    if (!results.has(key)) {
      const statsRow = db
        .prepare<[string], { eventCount: number; lastSeen: string | null }>(
          "SELECT COUNT(*) as eventCount, MAX(timestamp) as lastSeen FROM events WHERE user_id = ?",
        )
        .get(row.user_id);
      results.set(key, {
        userId: row.user_id,
        deviceId: row.device_id,
        eventCount: statsRow?.eventCount ?? 0,
        lastSeen: statsRow?.lastSeen ?? new Date().toISOString(),
      });
    }
  }

  // 3. User_id matches in identity_mappings
  const userMappingRows = db
    .prepare<[string], { user_id: string }>(
      "SELECT DISTINCT user_id FROM identity_mappings WHERE user_id LIKE ?",
    )
    .all(pattern);

  for (const row of userMappingRows) {
    const key = `user:${row.user_id}`;
    if (!results.has(key)) {
      const statsRow = db
        .prepare<[string], { eventCount: number; lastSeen: string | null }>(
          "SELECT COUNT(*) as eventCount, MAX(timestamp) as lastSeen FROM events WHERE user_id = ?",
        )
        .get(row.user_id);
      results.set(key, {
        userId: row.user_id,
        deviceId: null,
        eventCount: statsRow?.eventCount ?? 0,
        lastSeen: statsRow?.lastSeen ?? new Date().toISOString(),
      });
    }
  }

  // 4. Anonymous devices — device_id matches, no mapping exists, events have no user_id
  const anonRows = db
    .prepare<
      [string],
      { device_id: string; eventCount: number; lastSeen: string }
    >(
      `SELECT e.device_id, COUNT(*) as eventCount, MAX(e.timestamp) as lastSeen
       FROM events e
       WHERE e.device_id IS NOT NULL
         AND e.user_id IS NULL
         AND e.device_id LIKE ?
         AND NOT EXISTS (SELECT 1 FROM identity_mappings im WHERE im.device_id = e.device_id)
       GROUP BY e.device_id`,
    )
    .all(pattern);

  for (const row of anonRows) {
    const key = `device:${row.device_id}`;
    if (!results.has(key)) {
      results.set(key, {
        userId: null,
        deviceId: row.device_id,
        eventCount: row.eventCount,
        lastSeen: row.lastSeen,
      });
    }
  }

  const users: UserSummary[] = [...results.values()]
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, SEARCH_LIMIT)
    .map((r) => ({
      userId: r.userId,
      deviceId: r.deviceId,
      eventCount: r.eventCount,
      lastSeen: r.lastSeen,
    }));

  return Response.json({ users } satisfies UserSearchResponse);
}
