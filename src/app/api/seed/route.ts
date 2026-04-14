import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { seedDatabase } from "@/lib/seed";

export async function POST(): Promise<NextResponse> {
  const db = getDb();

  seedDatabase(db);

  const { eventCount } = db
    .prepare("SELECT COUNT(*) as eventCount FROM events")
    .get() as { eventCount: number };

  const { userCount } = db
    .prepare(
      "SELECT COUNT(DISTINCT user_id) as userCount FROM events WHERE user_id IS NOT NULL",
    )
    .get() as { userCount: number };

  const { mappingCount } = db
    .prepare("SELECT COUNT(*) as mappingCount FROM identity_mappings")
    .get() as { mappingCount: number };

  return NextResponse.json({
    success: true,
    eventCount,
    userCount,
    mappingCount,
  });
}
