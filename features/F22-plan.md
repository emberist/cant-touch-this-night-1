# F22 Plan

## Acceptance criteria
- [ ] Accepts 2–5 funnel steps and a date range
- [ ] Returns conversion rates between each consecutive step pair
- [ ] Returns overall conversion rate (step 1 to last step)
- [ ] Step order is respected by timestamp (step 2 must occur after step 1 for same user)
- [ ] Uses resolved identities (cross-device users count as one person)
- [ ] Rejects requests with fewer than 2 or more than 5 steps
- [ ] Step 1 count reflects unique resolved users who performed that event
- [ ] Counts decrease or stay equal from one step to the next (no step has more users than the previous)

## Dependencies
Completed features this builds on:
- **F1** (data contracts): `FunnelRequest`, `FunnelStep`, `FunnelResponse`, `ApiErrorResponse` — all defined in `src/lib/types/api.ts`
- **F2** (constants): `FUNNEL_MIN_STEPS`, `FUNNEL_MAX_STEPS` — defined in `src/lib/constants.ts`
- **F3** (storage): `getDb` — defined in `src/lib/db.ts`; SQLite schema with `events` and `identity_mappings` tables
- **F4** (identity resolution): `resolveUserId` — defined in `src/lib/identity.ts`; identity resolution on read path
- **F6** (event ingestion): POST `/api/events` already persists events with identity resolution

Sentinel files confirming all dependencies are done: `features/F1-done` through `features/F21-done` all exist.

Exact file paths that will be imported:
- `@/lib/db` → `getDb`
- `@/lib/constants` → `FUNNEL_MIN_STEPS`, `FUNNEL_MAX_STEPS`
- `@/lib/types/api` → `FunnelRequest`, `FunnelStep`, `FunnelResponse`, `ApiErrorResponse`

## Files to create or modify
- CREATE `src/app/api/funnels/route.ts` — POST handler for funnel analysis

## Implementation order

### Step 1: Create `src/app/api/funnels/route.ts` with the POST handler

The single file implements the full funnel computation:

1. **Parse and validate request body:**
   - Read JSON body and cast to `FunnelRequest`
   - Validate `steps` is an array with length between `FUNNEL_MIN_STEPS` and `FUNNEL_MAX_STEPS`; return 400 otherwise
   - Validate `startDate` and `endDate` are present and non-empty; return 400 otherwise

2. **Query events with resolved identity:**
   - Build a SQL query that fetches all events matching ANY of the step event names within the date range
   - Join with `identity_mappings` to get resolved identity: `COALESCE(e.user_id, im.user_id, e.device_id)` as the resolved user
   - Select: event_name, resolved_user, timestamp
   - Order by timestamp ASC (needed for step-order checking)

3. **Group events by resolved user:**
   - Build a map: resolved_user → array of `{ eventName, timestamp }` (already sorted by timestamp from SQL)

4. **Compute funnel progression per user:**
   - For each resolved user, walk through the funnel steps in order
   - Start at step 1: if the user has any event matching step 1's event name, they entered the funnel; record the timestamp of their first matching event for step 1
   - For step 2: find the first event matching step 2's event name that occurs AFTER the step 1 timestamp
   - Continue for each subsequent step: find the first matching event after the previous step's timestamp
   - A user who completes step N is counted for step N

5. **Build the response:**
   - For each step, count the number of users who reached it
   - `conversionFromPrevious`: for step 1 = 100; for step N = `(count_N / count_{N-1}) * 100`, or 0 if `count_{N-1}` is 0
   - `conversionFromFirst`: `(count_N / count_1) * 100`, or 0 if `count_1` is 0
   - `overallConversion`: same as `conversionFromFirst` of the last step
   - Round conversion rates to 2 decimal places for clean output
   - Return `FunnelResponse` with 200 status

## Sprint contract

- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] Linter → exit 0 (`pnpm lint`)
- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] File `src/app/api/funnels/route.ts` exists and exports `async function POST`
- [ ] HTTP check: POST `http://localhost:3000/api/funnels` with body `{"steps":["Page Viewed","Signup Started","Signup Completed"],"startDate":"2026-03-15","endDate":"2026-04-14"}` → response status 200, body contains `"steps"` array and `"overallConversion"` number
- [ ] HTTP check: POST `http://localhost:3000/api/funnels` with body `{"steps":["Page Viewed"],"startDate":"2026-03-15","endDate":"2026-04-14"}` → response status 400, body contains `"error"`
- [ ] HTTP check: POST `http://localhost:3000/api/funnels` with body `{"steps":["A","B","C","D","E","F"],"startDate":"2026-03-15","endDate":"2026-04-14"}` → response status 400, body contains `"error"`
- [ ] HTTP check: POST `http://localhost:3000/api/funnels` with body `{"steps":["Page Viewed","Signup Started"]}` → response status 400, body contains `"error"` (missing date range)
- [ ] HTTP check: response `steps` array has length equal to the number of steps in the request
- [ ] HTTP check: each step object in response contains keys `stepNumber`, `eventName`, `count`, `conversionFromPrevious`, `conversionFromFirst`
- [ ] HTTP check: step 1 `conversionFromPrevious` is 100
- [ ] HTTP check: step counts are monotonically non-increasing (each step count ≤ previous step count)

## Risks and open questions
- **Resolved identity for anonymous-only users:** Users with only a `device_id` and no mapping will be identified by their `device_id` via `COALESCE(e.user_id, im.user_id, e.device_id)`. This is consistent with the trends API pattern and means anonymous users can still progress through funnels.
- **Performance at scale:** The current approach loads all matching events into memory and processes them in JS. For the sample data size (10k events), this is fine. For very large datasets, a SQL-only window-function approach would be more efficient, but that's out of scope for this feature.
- **Duplicate event names in steps:** The spec doesn't address whether the same event name can appear multiple times in the funnel steps. The implementation should handle this naturally — if step 2 and step 3 are both "Page Viewed", step 3 requires a "Page Viewed" event after the one used for step 2. This falls out correctly from the timestamp-ordering logic.
