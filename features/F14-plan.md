# F14 Plan

## Acceptance criteria

- [ ] Returns a daily time series for "total events" measure
- [ ] Returns a daily time series for "unique users" measure
- [ ] Unique user count uses resolved identities (a user with 2 devices counts as 1)
- [ ] Weekly granularity groups events into weeks
- [ ] Date range filtering works correctly
- [ ] Missing dates/weeks are filled with value 0 (no gaps)
- [ ] Defaults to last 30 days, daily granularity
- [ ] Invalid or missing parameters return appropriate errors

## Dependencies

Completed features this builds on: F1 (types), F2 (constants), F3 (db), F4 (identity), F5 (identity cluster), F6 (event ingestion API).

Sentinel files: `features/F1-done.md` through `features/F13-done.md` all exist.

Exact file paths that will be imported or extended:
- `src/lib/types/api.ts` — imports `TrendsQueryParams`, `TrendsResponse`, `TrendsSeries`, `TrendsDataPoint`, `TrendsMeasure`, `TrendsGranularity`, `ApiErrorResponse`
- `src/lib/types/domain.ts` — imports `PropertyValue` (indirectly via api.ts)
- `src/lib/constants.ts` — imports `DEFAULT_DATE_RANGE_DAYS`
- `src/lib/db.ts` — imports `getDb`
- `src/lib/identity.ts` — imports `resolveUserId`

## Files to create or modify

- CREATE `src/app/api/trends/route.ts` — GET handler for `/api/trends`
- CREATE `src/app/api/trends/route.test.ts` — unit tests for the trends endpoint

## Implementation order

1. **Create `src/app/api/trends/route.ts`** — implement the `GET` handler:
   - Parse query parameters: `eventName` (required), `measure` (default `total_events`), `startDate`/`endDate` (default last 30 days), `granularity` (default `daily`).
   - Validate: return 400 if `eventName` is missing; only accept `total_events` and `unique_users` as measures for F14 scope.
   - Build SQL query to aggregate events by time bucket:
     - For `total_events`: `COUNT(*)` grouped by `date(timestamp)` (daily) or `strftime('%Y-W%W', timestamp)` (weekly), filtered by `event_name` and date range.
     - For `unique_users`: `COUNT(DISTINCT ...)` on the resolved user identity. Since identity resolution applies on read, the resolved identity is `COALESCE(im.user_id, e.user_id, e.device_id)` — join `events` with `identity_mappings` on `e.device_id = im.device_id` (LEFT JOIN). For truly anonymous events (no user_id, no mapping), fall back to device_id so they count as distinct anonymous entities.
   - Generate the full date/week series for the requested range, filling gaps with 0.
   - Return `TrendsResponse` with a single `TrendsSeries` named after the event.

2. **Create `src/app/api/trends/route.test.ts`** — unit tests following the established mock-DB pattern from F6/F11:
   - `vi.mock('@/lib/db')` + unique temp DB per test.
   - Test: daily total_events returns correct counts per day.
   - Test: daily unique_users with identity resolution (2 devices → 1 user counts as 1).
   - Test: weekly granularity groups correctly.
   - Test: date range filtering excludes out-of-range events.
   - Test: missing dates are filled with 0.
   - Test: defaults to last 30 days and daily granularity.
   - Test: missing eventName returns 400.
   - Test: response shape matches `TrendsResponse`.

## Sprint contract

- [ ] Test suite → `pnpm test` exits 0 with 0 failures
- [ ] Lint check → `pnpm lint` exits 0
- [ ] Type check → `pnpm typecheck` exits 0
- [ ] Build check → `pnpm build` exits 0
- [ ] File `src/app/api/trends/route.ts` exists and exports `GET`
- [ ] File `src/app/api/trends/route.test.ts` exists
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page+Viewed` returns JSON with top-level key `series` that is an array
- [ ] HTTP check: `GET http://localhost:3000/api/trends` (no eventName) returns status 400 with JSON containing `error`
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page+Viewed&measure=unique_users` returns JSON with `series` array where `series[0].data` is an array of objects with `date` and `value` keys
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page+Viewed&granularity=weekly` returns JSON with `series` array (fewer data points than daily for same range)

## Risks and open questions

- **Weekly bucketing strategy**: SQLite's `strftime('%W', ...)` returns ISO week numbers. The series label for weekly buckets should use the Monday of each week as the `date` value (e.g., `2026-03-16`) so the UI can render it as a date. This is an implementation detail, not a spec ambiguity.
- **Resolved identity for unique users**: The query must LEFT JOIN `identity_mappings` to resolve device-only events. For events with an explicit `user_id` column, use that directly. For events with only `device_id`, use the mapped `user_id` if a mapping exists, otherwise fall back to `device_id` as a distinct anonymous identity. This matches the `resolveUserId` logic but must be done in SQL for performance (no per-row function calls).
- **F14 scope**: The spec for Task 11 only covers `total_events` and `unique_users`. Numeric aggregation measures (sum/avg/min/max) and breakdowns are Task 13 and Task 15 respectively. The route should accept them in the type signature (per the existing `TrendsMeasure` type) but return a 400 "not yet implemented" or similar for now, so F14 doesn't block F15/F16.
