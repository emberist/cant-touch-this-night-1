import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { getIdentityCluster, resolveUserId } from "@/lib/identity";
import type {
  ApiErrorResponse,
  ResolvedEvent,
  UserProfileDetail,
} from "@/lib/types";
import type { PropertyValue } from "@/lib/types/domain";

type EventRow = {
  id: string;
  event_name: string;
  device_id: string | null;
  user_id: string | null;
  properties: string;
  timestamp: string;
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
): Promise<Response> {
  const { userId } = await params;

  const url = new URL(request.url);
  const rawLimit = url.searchParams.get("limit");
  const rawOffset = url.searchParams.get("offset");

  const limit =
    rawLimit !== null
      ? Math.min(Math.max(1, parseInt(rawLimit, 10) || 1), MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;
  const offset =
    rawOffset !== null ? Math.max(0, parseInt(rawOffset, 10) || 0) : 0;

  const db = getDb();

  const deviceIds = getIdentityCluster(userId);

  const hasDevices = deviceIds.length > 0;
  const placeholders = deviceIds.map(() => "?").join(", ");

  const whereClause = hasDevices
    ? `WHERE (user_id = ? OR device_id IN (${placeholders}))`
    : "WHERE user_id = ?";
  const queryParams: unknown[] = hasDevices ? [userId, ...deviceIds] : [userId];

  const countRow = db
    .prepare<
      unknown[],
      { total: number; firstSeen: string | null; lastSeen: string | null }
    >(
      `SELECT COUNT(*) as total, MIN(timestamp) as firstSeen, MAX(timestamp) as lastSeen
       FROM events
       ${whereClause}`,
    )
    .get(...queryParams);

  const total = countRow?.total ?? 0;

  if (total === 0 && !hasDevices) {
    return Response.json(
      { error: `User '${userId}' not found` } satisfies ApiErrorResponse,
      { status: 404 },
    );
  }

  const rows = db
    .prepare<unknown[], EventRow>(
      `SELECT id, event_name, device_id, user_id, properties, timestamp
       FROM events
       ${whereClause}
       ORDER BY timestamp ASC
       LIMIT ? OFFSET ?`,
    )
    .all(...queryParams, limit, offset);

  const events: ResolvedEvent[] = rows.map((row) => {
    let parsedProperties: Record<string, PropertyValue> = {};
    try {
      parsedProperties = JSON.parse(row.properties) as Record<
        string,
        PropertyValue
      >;
    } catch {
      parsedProperties = {};
    }

    return {
      id: row.id,
      eventName: row.event_name,
      deviceId: row.device_id,
      userId: row.user_id,
      properties: parsedProperties,
      timestamp: row.timestamp,
      resolvedUserId: resolveUserId(row.device_id, row.user_id),
    };
  });

  const profile: UserProfileDetail = {
    userId,
    deviceIds,
    firstSeen: countRow?.firstSeen ?? "",
    lastSeen: countRow?.lastSeen ?? "",
    eventCount: total,
    events,
    eventsTotal: total,
  };

  return Response.json(profile);
}
