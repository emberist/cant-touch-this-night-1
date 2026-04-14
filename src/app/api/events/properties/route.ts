/**
 * GET /api/events/properties
 *
 * Returns property metadata for a given event type: all distinct property keys
 * with their detected data type ("string" or "number"). Detection uses SQLite's
 * built-in typeof() on json_extract values — if ALL sampled non-null values for
 * a key are numeric (integer or real), the key is classified as "number";
 * otherwise it is "string".
 *
 * F16 scope: property metadata for the Insights UI numeric aggregation controls.
 */

import { getDb } from "@/lib/db";
import type {
  ApiErrorResponse,
  PropertyMeta,
  PropertyMetaResponse,
} from "@/lib/types/api";

// ---------------------------------------------------------------------------
// Row types
// ---------------------------------------------------------------------------

type KeyRow = { key: string };
type TypeRow = { type_name: string };

// ---------------------------------------------------------------------------
// GET handler
// ---------------------------------------------------------------------------

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);

  const eventName = url.searchParams.get("eventName");
  if (eventName === null || eventName.trim() === "") {
    return Response.json(
      {
        error: "eventName is required and must be a non-empty string",
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const db = getDb();

  // Collect all distinct property keys for this event type using json_each.
  // SQLite's json_each() table-valued function expands each JSON object into rows.
  const keyRows = db
    .prepare<unknown[], KeyRow>(
      `SELECT DISTINCT je.key
       FROM events, json_each(events.properties) AS je
       WHERE event_name = ?
       ORDER BY je.key ASC`,
    )
    .all(eventName);

  if (keyRows.length === 0) {
    return Response.json({ properties: [] } satisfies PropertyMetaResponse);
  }

  // For each key, determine the detected type.
  // A key is classified as "number" only if all sampled non-null values have
  // SQLite typeof "integer" or "real". Any single non-numeric value causes
  // the key to be classified as "string".
  const properties: PropertyMeta[] = [];

  for (const { key } of keyRows) {
    // Count total non-null values for this key
    const totalRows = db
      .prepare<unknown[], { cnt: number }>(
        `SELECT COUNT(*) AS cnt
         FROM events
         WHERE event_name = ?
           AND json_extract(properties, '$.' || ?) IS NOT NULL`,
      )
      .get(eventName, key);

    const total = totalRows?.cnt ?? 0;

    if (total === 0) {
      // All values are null — treat as string (no numeric evidence)
      properties.push({ key, type: "string" });
      continue;
    }

    // Count how many of those values are numeric (integer or real)
    const numericRows = db
      .prepare<unknown[], { cnt: number }>(
        `SELECT COUNT(*) AS cnt
         FROM events
         WHERE event_name = ?
           AND json_extract(properties, '$.' || ?) IS NOT NULL
           AND typeof(json_extract(properties, '$.' || ?)) IN ('integer', 'real')`,
      )
      .get(eventName, key, key);

    const numericCount = numericRows?.cnt ?? 0;

    // Only classify as "number" if ALL non-null values are numeric
    const detectedType: "string" | "number" =
      numericCount === total ? "number" : "string";
    properties.push({ key, type: detectedType });
  }

  return Response.json({ properties } satisfies PropertyMetaResponse);
}
