# F16 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/events/properties/route.test.ts` — property metadata endpoint (GET /api/events/properties)
- `src/app/api/trends/route.f16.test.ts` — numeric aggregation measures (sum/average/min/max) for the trends route

> **Naming note:** The plan specified `route.test.f16.ts`, but Vitest's default include glob (`**/*.{test,spec}.{js,ts,...}`) requires the `test` segment to immediately precede the file extension. `route.test.f16.ts` ends in `.f16.ts`, not `.test.ts`, so it would not be auto-discovered. The file was renamed to `route.f16.test.ts` (ends in `.test.ts`) so it runs under `pnpm test` without config changes.

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Trends API accepts `sum` with `property` param | `route.f16.test.ts` | `sum measure returns correct daily totals for a numeric property` |
| Trends API accepts `average` with `property` param | `route.f16.test.ts` | `average measure returns correct daily averages for a numeric property` |
| Trends API accepts `min` with `property` param | `route.f16.test.ts` | `min measure returns correct daily minimums for a numeric property` |
| Trends API accepts `max` with `property` param | `route.f16.test.ts` | `max measure returns correct daily maximums for a numeric property` |
| Sum returns correct daily totals | `route.f16.test.ts` | `sum measure returns correct daily totals for a numeric property` |
| Average returns correct values | `route.f16.test.ts` | `average measure returns correct daily averages for a numeric property` |
| Average and sum differ for same data | `route.f16.test.ts` | `average and sum return different values for the same data` |
| Min returns correct values | `route.f16.test.ts` | `min measure returns correct daily minimums for a numeric property` |
| Max returns correct values | `route.f16.test.ts` | `max measure returns correct daily maximums for a numeric property` |
| Min and max differ for same data | `route.f16.test.ts` | `min and max return different values for the same data` |
| Missing `property` for `sum` → 400 | `route.f16.test.ts` | `returns 400 when measure is 'sum' and property param is missing` |
| Missing `property` for `average` → 400 | `route.f16.test.ts` | `returns 400 when measure is 'average' and property param is missing` |
| Missing `property` for `min` → 400 | `route.f16.test.ts` | `returns 400 when measure is 'min' and property param is missing` |
| Missing `property` for `max` → 400 | `route.f16.test.ts` | `returns 400 when measure is 'max' and property param is missing` |
| Empty `property` for `sum` → 400 | `route.f16.test.ts` | `returns 400 when measure is 'sum' and property param is an empty string` |
| Events without the property excluded (not counted as 0) | `route.f16.test.ts` | `events without the specified property are excluded from sum aggregation` |
| Gap-fill with 0 for empty buckets | `route.f16.test.ts` | `buckets with no matching events are gap-filled with value 0` |
| Weekly granularity works with numeric aggregation | `route.f16.test.ts` | `weekly granularity produces fewer buckets than daily for the same date range` |
| Weekly aggregates same-week values | `route.f16.test.ts` | `weekly sum aggregates values from the same week into one bucket` |
| Regression: `total_events` still works | `route.f16.test.ts` | `regression: total_events measure still returns 200 with series array` |
| Regression: `unique_users` still works | `route.f16.test.ts` | `regression: unique_users measure still returns 200 with series array` |
| Property metadata endpoint returns `properties` array | `route.test.ts` (properties) | `returns 200 with a top-level 'properties' array` |
| Missing `eventName` → 400 | `route.test.ts` (properties) | `returns 400 when eventName query param is missing` |
| Empty `eventName` → 400 | `route.test.ts` (properties) | `returns 400 when eventName is an empty string` |
| Numeric (integer) property classified as `"number"` | `route.test.ts` (properties) | `classifies an integer numeric property as 'number'` |
| Numeric (float) property classified as `"number"` | `route.test.ts` (properties) | `classifies a float numeric property as 'number'` |
| String property classified as `"string"` | `route.test.ts` (properties) | `classifies a string property as 'string'` |
| Mixed-type property classified as `"string"` | `route.test.ts` (properties) | `classifies a mixed-type property (some string, some number values) as 'string'` |
| Empty properties when no events have properties | `route.test.ts` (properties) | `returns empty properties array when events have no properties` |
| Properties isolated to requested event name | `route.test.ts` (properties) | `returns only properties belonging to the specified event name` |
| Properties sorted alphabetically by key | `route.test.ts` (properties) | `returns properties sorted alphabetically by key` |
| No duplicate keys | `route.test.ts` (properties) | `returns distinct property keys (no duplicates) across multiple events` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`GET http://localhost:3000/api/events/properties?eventName=Page%20Viewed` returns JSON with `properties` array** — requires a running server; unit tests cover the handler logic directly, which is equivalent, but the HTTP check verifies routing wiring.
- **`GET http://localhost:3000/api/events/properties` (no eventName) returns status 400** — same: routing-layer verification needs a live server.
- **`GET http://localhost:3000/api/trends?eventName=Purchase%20Completed&measure=sum&property=amount` returns `series[0].data` with `date`/`value` keys** — handler logic is covered in unit tests; the HTTP check verifies the route is registered.
- **`GET http://localhost:3000/api/trends?eventName=Purchase%20Completed&measure=sum` (no property) returns 400** — handler covered; HTTP routing check needs a live server.
- **`GET http://localhost:3000/api/trends?eventName=Page%20Viewed&measure=total_events` returns 200 (regression)** — handler tested in `route.f16.test.ts`; HTTP check verifies no routing-level regression.
- **`GET http://localhost:3000/api/trends?eventName=Page%20Viewed&measure=unique_users` returns 200 (regression)** — same as above.
