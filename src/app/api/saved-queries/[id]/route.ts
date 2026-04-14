import { getDb } from "@/lib/db";
import type { ApiErrorResponse } from "@/lib/types";

export async function DELETE(
  _request: Request,
  { params: routeParams }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const params = await routeParams;
  const id = params.id;

  const db = getDb();

  const existing = db
    .prepare<[string], { id: string }>(
      "SELECT id FROM saved_queries WHERE id = ?",
    )
    .get(id);

  if (!existing) {
    return Response.json(
      { error: `Saved query '${id}' not found` } satisfies ApiErrorResponse,
      { status: 404 },
    );
  }

  db.prepare("DELETE FROM saved_queries WHERE id = ?").run(id);

  return Response.json({ success: true });
}
