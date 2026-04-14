import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { createMapping, resolveUserId } from "@/lib/identity";
import type {
  ApiErrorResponse,
  EventIngestionRequest,
  EventIngestionResponse,
  EventQueryResponse,
  ResolvedEvent,
} from "@/lib/types/api";
import type { PropertyValue } from "@/lib/types/domain";

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body" } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const payload = body as Partial<EventIngestionRequest>;

  if (
    !payload.eventName ||
    typeof payload.eventName !== "string" ||
    payload.eventName.trim() === ""
  ) {
    return Response.json(
      {
        error: "eventName is required and must be a non-empty string",
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  if (!payload.deviceId && !payload.userId) {
    return Response.json(
      {
        error: "At least one of deviceId or userId must be provided",
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const id = crypto.randomUUID();
  const timestamp = payload.timestamp ?? new Date().toISOString();
  const properties = JSON.stringify(payload.properties ?? {});
  const deviceId = payload.deviceId ?? null;
  const userId = payload.userId ?? null;

  const db = getDb();
  db.prepare(
    "INSERT INTO events (id, event_name, device_id, user_id, properties, timestamp) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(id, payload.eventName, deviceId, userId, properties, timestamp);

  if (deviceId !== null && userId !== null) {
    createMapping(deviceId, userId);
  }

  return Response.json({ id } satisfies EventIngestionResponse, {
    status: 201,
  });
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const eventName = url.searchParams.get("eventName") ?? undefined;

  const rawLimit = url.searchParams.get("limit");
  const rawOffset = url.searchParams.get("offset");

  const limit =
    rawLimit !== null
      ? Math.min(Math.max(1, parseInt(rawLimit, 10) || 1), MAX_PAGE_SIZE)
      : DEFAULT_PAGE_SIZE;
  const offset =
    rawOffset !== null ? Math.max(0, parseInt(rawOffset, 10) || 0) : 0;

  const db = getDb();

  const whereClause = eventName ? "WHERE event_name = ?" : "";
  const params: unknown[] = eventName ? [eventName] : [];

  type EventRow = {
    id: string;
    event_name: string;
    device_id: string | null;
    user_id: string | null;
    properties: string;
    timestamp: string;
  };

  const rows = db
    .prepare<unknown[], EventRow>(
      `SELECT id, event_name, device_id, user_id, properties, timestamp
       FROM events
       ${whereClause}
       ORDER BY timestamp DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset);

  const countRow = db
    .prepare<unknown[], { total: number }>(
      `SELECT COUNT(*) AS total FROM events ${whereClause}`,
    )
    .get(...params);

  const total = countRow?.total ?? 0;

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

    const resolvedUserId = resolveUserId(row.device_id, row.user_id);

    return {
      id: row.id,
      eventName: row.event_name,
      deviceId: row.device_id,
      userId: row.user_id,
      properties: parsedProperties,
      timestamp: row.timestamp,
      resolvedUserId,
    };
  });

  return Response.json({ events, total } satisfies EventQueryResponse);
}
