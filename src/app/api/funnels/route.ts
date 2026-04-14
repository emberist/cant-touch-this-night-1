/**
 * POST /api/funnels
 *
 * Computes step-by-step funnel conversion rates using resolved identities.
 * Accepts 2–5 ordered event names and a date range. Returns per-step counts
 * and conversion rates (step-to-step and from step 1), plus an overall rate.
 *
 * Identity resolution: COALESCE(e.user_id, im.user_id, e.device_id) ensures
 * cross-device users are counted as one person.
 */

import { FUNNEL_MAX_STEPS, FUNNEL_MIN_STEPS } from "@/lib/constants";
import { getDb } from "@/lib/db";
import type {
  ApiErrorResponse,
  FunnelRequest,
  FunnelResponse,
  FunnelStep,
} from "@/lib/types/api";

// ---------------------------------------------------------------------------
// Row type returned by the SQL query
// ---------------------------------------------------------------------------

type EventRow = {
  event_name: string;
  resolved_user: string;
  timestamp: string;
};

// ---------------------------------------------------------------------------
// POST handler
// ---------------------------------------------------------------------------

export async function POST(request: Request): Promise<Response> {
  // Parse and validate request body
  let body: Partial<FunnelRequest>;
  try {
    body = (await request.json()) as Partial<FunnelRequest>;
  } catch {
    return Response.json(
      { error: "Invalid JSON body" } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const { steps, startDate, endDate } = body;

  // Validate steps
  if (
    !Array.isArray(steps) ||
    steps.length < FUNNEL_MIN_STEPS ||
    steps.length > FUNNEL_MAX_STEPS
  ) {
    return Response.json(
      {
        error: `'steps' must be an array with ${FUNNEL_MIN_STEPS}–${FUNNEL_MAX_STEPS} event names`,
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  // Validate date range
  if (
    typeof startDate !== "string" ||
    startDate.trim() === "" ||
    typeof endDate !== "string" ||
    endDate.trim() === ""
  ) {
    return Response.json(
      {
        error: "'startDate' and 'endDate' are required (YYYY-MM-DD format)",
      } satisfies ApiErrorResponse,
      { status: 400 },
    );
  }

  const db = getDb();

  // Build SQL placeholders for the IN clause
  const placeholders = steps.map(() => "?").join(", ");

  // Query all relevant events with resolved identity, ordered by timestamp ASC.
  // COALESCE(e.user_id, im.user_id, e.device_id) is the identity resolution pattern.
  const rows = db
    .prepare<unknown[], EventRow>(
      `SELECT e.event_name,
              COALESCE(e.user_id, im.user_id, e.device_id) AS resolved_user,
              e.timestamp
       FROM events e
       LEFT JOIN identity_mappings im ON e.device_id = im.device_id
       WHERE e.event_name IN (${placeholders})
         AND date(e.timestamp) >= ?
         AND date(e.timestamp) <= ?
       ORDER BY e.timestamp ASC`,
    )
    .all(...steps, startDate, endDate);

  // Group events by resolved user: resolved_user → [{eventName, timestamp}, ...]
  // Already sorted by timestamp from SQL, so order is preserved.
  const userEvents = new Map<
    string,
    Array<{ eventName: string; timestamp: string }>
  >();

  for (const row of rows) {
    const key = row.resolved_user;
    const existing = userEvents.get(key);
    if (existing) {
      existing.push({ eventName: row.event_name, timestamp: row.timestamp });
    } else {
      userEvents.set(key, [
        { eventName: row.event_name, timestamp: row.timestamp },
      ]);
    }
  }

  // Compute how many unique resolved users reached each funnel step.
  // A user reaches step N only if they performed step N after completing step N-1.
  const stepCounts = new Array<number>(steps.length).fill(0);

  for (const events of userEvents.values()) {
    let prevTimestamp: string | null = null;
    let currentStepIndex = 0;

    for (const event of events) {
      if (currentStepIndex >= steps.length) break;

      const targetEventName = steps[currentStepIndex];

      if (event.eventName === targetEventName) {
        // Step 1 has no timestamp constraint; subsequent steps must be after the previous.
        if (prevTimestamp === null || event.timestamp > prevTimestamp) {
          stepCounts[currentStepIndex]++;
          prevTimestamp = event.timestamp;
          currentStepIndex++;
        }
      }
    }
  }

  // Build response steps with conversion rates.
  const count1 = stepCounts[0] ?? 0;

  const responseSteps: FunnelStep[] = steps.map((eventName, index) => {
    const count = stepCounts[index] ?? 0;
    const prevCount = index === 0 ? null : (stepCounts[index - 1] ?? 0);

    const conversionFromPrevious =
      index === 0 || prevCount === null
        ? 100
        : prevCount === 0
          ? 0
          : Math.round((count / prevCount) * 100 * 100) / 100;

    const conversionFromFirst =
      index === 0
        ? 100
        : count1 === 0
          ? 0
          : Math.round((count / count1) * 100 * 100) / 100;

    return {
      stepNumber: index + 1,
      eventName,
      count,
      conversionFromPrevious,
      conversionFromFirst,
    };
  });

  const lastStep = responseSteps[responseSteps.length - 1];
  const overallConversion = lastStep?.conversionFromFirst ?? 0;

  return Response.json({
    steps: responseSteps,
    overallConversion,
  } satisfies FunnelResponse);
}
