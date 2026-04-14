import { getDb } from "@/lib/db";
import { createMapping } from "@/lib/identity";
import type {
  ApiErrorResponse,
  EventIngestionRequest,
  EventIngestionResponse,
} from "@/lib/types/api";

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
