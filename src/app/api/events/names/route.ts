import { getDb } from "@/lib/db";
import type { EventNamesResponse } from "@/lib/types/api";

export async function GET(_request: Request): Promise<Response> {
  const db = getDb();

  const rows = db
    .prepare<[], { event_name: string }>(
      "SELECT DISTINCT event_name FROM events ORDER BY event_name ASC",
    )
    .all();

  const names = rows.map((r) => r.event_name);

  return Response.json({ names } satisfies EventNamesResponse);
}
