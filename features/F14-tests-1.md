# F14 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/trends/route.test.ts` — covers all unit-testable sprint contract criteria for the GET /api/trends handler

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Missing `eventName` → 400 with `error` field | route.test.ts | "returns 400 when eventName query parameter is missing" |
| Empty `eventName` → 400 | route.test.ts | "returns 400 when eventName is an empty string" |
| Response has top-level `series` array | route.test.ts | "response body contains a top-level 'series' array" |
| `series[0].data` has `date` (string) and `value` (number) | route.test.ts | "series[0].data contains objects with 'date' (string) and 'value' (number) keys" |
| `series[0].name` matches `eventName` | route.test.ts | "series[0].name matches the requested eventName" |
| Daily `total_events` returns correct per-day counts | route.test.ts | "returns correct event counts per day for the total_events measure" |
| Only events matching `eventName` are counted | route.test.ts | "counts only events matching the requested eventName" |
| Missing dates filled with 0 (no gaps) | route.test.ts | "fills missing days with value 0 so there are no gaps in the series" |
| Series length = endDate − startDate + 1 for daily | route.test.ts | "series contains exactly (endDate − startDate + 1) data points for daily granularity" |
| All-zero series when no events in DB | route.test.ts | "all-zero series is returned when no events exist in the database" |
| `unique_users`: 2 devices → 1 user = 1 unique | route.test.ts | "unique_users counts each resolved identity once when two devices map to the same user" |
| `unique_users`: mixed mapped + anonymous devices | route.test.ts | "unique_users counts distinct resolved identities for mapped and anonymous devices" |
| `unique_users` ≤ `total_events` for same day | route.test.ts | "unique_users is always ≤ total_events for the same day" |
| `unique_users` with explicit `user_id` on event | route.test.ts | "unique_users counts an event with an explicit userId correctly" |
| Weekly groups same-week events into one bucket | route.test.ts | "weekly granularity groups events from the same calendar week into one bucket" |
| Weekly produces fewer points than daily | route.test.ts | "weekly granularity produces fewer data points than daily for the same date range" |
| Weekly bucket date is the Monday of the week | route.test.ts | "weekly bucket date is the Monday of the ISO week" |
| Date range filtering excludes out-of-range events | route.test.ts | "excludes events outside the explicitly specified date range" |
| Default date range is last 30 days (60-day-old event excluded) | route.test.ts | "defaults to last 30 days when no startDate/endDate are provided" |
| Default series has ~30 daily data points | route.test.ts | "default series has approximately 30 daily data points" |
| Default granularity is daily | route.test.ts | "defaults to daily granularity when no granularity param is provided" |
| Default measure is `total_events` | route.test.ts | "defaults to total_events measure when no measure param is provided" |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`GET http://localhost:3000/api/trends?eventName=Page+Viewed` returns JSON with top-level key `series` that is an array** — requires a running server; the route handler is tested directly via unit tests which cover the same logic.
- **`GET http://localhost:3000/api/trends` (no eventName) returns status 400 with JSON containing `error`** — same as above; the 400 behaviour is verified in unit tests by calling the handler directly.
- **`GET http://localhost:3000/api/trends?eventName=X&measure=unique_users` returns `series[0].data` as array with `date`/`value` keys** — covered by unit tests; HTTP verification requires a running server.
- **`GET http://localhost:3000/api/trends?eventName=X&granularity=weekly` returns fewer data points than daily** — covered by unit tests; the HTTP-level check requires a running server.
