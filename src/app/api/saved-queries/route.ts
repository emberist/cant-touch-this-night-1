import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import type {
  ApiErrorResponse,
  SavedQueryCreateRequest,
  SavedQueryListResponse,
  SavedQueryResponse,
} from "@/lib/types";
import type { SavedQuery, SavedQueryType } from "@/lib/types/domain";

const VALID_TYPES: ReadonlySet<string> = new Set(["trends", "funnel"]);

type SavedQueryRow = {
  id: string;
  name: string;
  type: string;
  config: string;
  created_at: string;
};

function rowToSavedQuery(row: SavedQueryRow): SavedQuery {
  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(row.config) as Record<string, unknown>;
  } catch {
    config = {};
  }
  return {
    id: row.id,
    name: row.name,
    type: row.type as SavedQueryType,
    config,
    createdAt: row.created_at,
  };
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const type = url.searchParams.get("type");

  const db = getDb();

  const rows = type
    ? (db
        .prepare<[string], SavedQueryRow>(
          "SELECT id, name, type, config, created_at FROM saved_queries WHERE type = ? ORDER BY created_at DESC",
        )
        .all(type) as SavedQueryRow[])
    : (db
        .prepare<[], SavedQueryRow>(
          "SELECT id, name, type, config, created_at FROM saved_queries ORDER BY created_at DESC",
        )
        .all() as SavedQueryRow[]);

  const queries = rows.map(rowToSavedQuery);

  return Response.json({ queries } satisfies SavedQueryListResponse);
}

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

  const { name, type, config } = body as Partial<SavedQueryCreateRequest>;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return Response.json(
      {
        error: "name is required and must be a non-empty string",
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  if (!type || !VALID_TYPES.has(type)) {
    return Response.json(
      {
        error: `type must be one of: ${[...VALID_TYPES].join(", ")}`,
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const configJson = JSON.stringify(config ?? {});

  const db = getDb();
  db.prepare(
    "INSERT INTO saved_queries (id, name, type, config, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(id, name.trim(), type, configJson, createdAt);

  const savedQuery: SavedQueryResponse = {
    id,
    name: name.trim(),
    type: type as SavedQueryType,
    config: (config ?? {}) as Record<string, unknown>,
    createdAt,
  };

  return Response.json(savedQuery, { status: 201 });
}
