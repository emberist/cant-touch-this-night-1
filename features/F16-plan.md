# F16 Plan

## Acceptance criteria

- [ ] Trends API accepts sum, average, min, and max measures with a property parameter
- [ ] Sum of a numeric property returns correct daily/weekly totals
- [ ] Average, min, and max return correct values
- [ ] Missing property parameter for numeric measures returns an error
- [ ] A property metadata endpoint returns property keys with their detected types
- [ ] Numeric properties are correctly detected as "number"
- [ ] String properties are correctly detected as "string"

## Dependencies

Completed features this builds on:
- **F1** (data contracts) — types at `src/lib/types/api.ts`: `TrendsMeasure` already includes `"sum" | "average" | "min" | "max"`, `TrendsQueryParams` already has `property?: string`, `PropertyMeta` and `PropertyMetaResponse` types already defined
- **F2** (shared constants) — `src/lib/constants.ts`: `DEFAULT_DATE_RANGE_DAYS`
- **F3** (db) — `src/lib/db.ts`: `getDb`
- **F14** (trends API) — `src/app/api/trends/route.ts`: existing GET handler with `total_events` and `unique_users`; lines 110-117 currently reject other measures with 400

Sentinel files: `features/F14-done.md` exists.

Exact file paths that will be imported or extended:
- `src/app/api/trends/route.ts` — extend to handle sum/average/min/max measures with `property` query param
- `src/lib/types/api.ts` — imports `PropertyMeta`, `PropertyMetaResponse`, `ApiErrorResponse` (no changes needed, types already defined)
- `src/lib/constants.ts` — imports `DEFAULT_DATE_RANGE_DAYS` (no changes needed)
- `src/lib/db.ts` — imports `getDb`

## Files to create or modify

- MODIFY `src/app/api/trends/route.ts` — extend GET handler to support `sum`, `average`, `min`, `max` measures with a `property` query parameter; extract numeric property values from JSON `properties` column via `json_extract()`; aggregate per time bucket
- CREATE `src/app/api/events/properties/route.ts` — GET handler accepting `eventName` query param, returns `PropertyMetaResponse` with detected types by sampling property values from events
- CREATE `src/app/api/events/properties/route.test.ts` — unit tests for property metadata endpoint
- CREATE `src/app/api/trends/route.test.f16.ts` — additional unit tests for numeric aggregation measures (kept separate to avoid modifying the existing F14 test file)

## Implementation order

1. **Create `src/app/api/events/properties/route.ts`** — GET handler for property metadata:
   - Accept `eventName` query param (required, return 400 if missing)
   - Query the `events` table for rows matching the event name
   - Extract all distinct property keys from the JSON `properties` column using SQLite `json_each()`
   - For each key, sample values to detect the type: if all sampled non-null values are numeric (can be parsed as numbers), classify as `"number"`; otherwise `"string"`
   - Return `PropertyMetaResponse`: `{ properties: [{ key, type }] }` sorted by key
   - Detection approach: use `SELECT DISTINCT json_each.key FROM events, json_each(events.properties) WHERE event_name = ?` to get keys, then for each key check if `json_extract(properties, '$.' || key)` values are numeric using `typeof(json_extract(...)) IN ('integer', 'real')` or a CAST check

2. **Create `src/app/api/events/properties/route.test.ts`** — unit tests:
   - Test: returns property keys with correct detected types (string vs number)
   - Test: returns 400 when eventName is missing
   - Test: returns empty array when event has no properties
   - Test: numeric detection works for integer and float values
   - Test: mixed-type property (some string, some number) classified as "string"
   - Uses the established mock-DB pattern from F14 tests

3. **Modify `src/app/api/trends/route.ts`** — extend the GET handler:
   - Remove the early rejection of `sum`/`average`/`min`/`max` measures (lines 110-117)
   - Add `property` query param parsing: `url.searchParams.get("property")`
   - For numeric measures (`sum`, `average`, `min`, `max`): if `property` is missing or empty, return 400 error
   - Build SQL queries that extract the numeric property value via `CAST(json_extract(properties, '$.' || ?) AS REAL)` and aggregate:
     - `sum`: `SUM(CAST(json_extract(properties, '$.' || ?) AS REAL))`
     - `average`: `AVG(CAST(json_extract(properties, '$.' || ?) AS REAL))`
     - `min`: `MIN(CAST(json_extract(properties, '$.' || ?) AS REAL))`
     - `max`: `MAX(CAST(json_extract(properties, '$.' || ?) AS REAL))`
   - Filter to only rows where the property exists and is numeric: `json_extract(properties, '$.' || ?) IS NOT NULL AND typeof(json_extract(properties, '$.' || ?)) IN ('integer', 'real')`
   - Apply same date range, event name filter, and daily/weekly bucketing as existing measures
   - Gap-fill with 0 for buckets with no matching events (same pattern as total_events)
   - Round average values to 2 decimal places for cleaner output

4. **Create `src/app/api/trends/route.test.f16.ts`** — unit tests for numeric aggregation:
   - Test: sum measure returns correct daily totals for a numeric property
   - Test: average measure returns correct values (different from sum)
   - Test: min and max return correct values
   - Test: missing `property` param for sum measure returns 400
   - Test: weekly granularity works with numeric aggregation
   - Test: events without the specified property are excluded (not counted as 0)
   - Test: gap-filling works (buckets with no events get value 0)
   - Test: existing `total_events` and `unique_users` measures still work (regression)
   - Uses the same mock-DB isolation pattern

## Sprint contract

- [ ] Test suite → `pnpm test` exits 0 with 0 failures
- [ ] Lint check → `pnpm lint` exits 0
- [ ] Type check → `pnpm typecheck` exits 0
- [ ] Build check → `pnpm build` exits 0
- [ ] File `src/app/api/events/properties/route.ts` exists and exports `GET`
- [ ] File `src/app/api/events/properties/route.test.ts` exists
- [ ] File `src/app/api/trends/route.test.f16.ts` exists
- [ ] HTTP check: `GET http://localhost:3000/api/events/properties?eventName=Page%20Viewed` returns JSON with top-level key `properties` that is an array
- [ ] HTTP check: `GET http://localhost:3000/api/events/properties` (no eventName) returns status 400 with JSON containing `error`
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Purchase%20Completed&measure=sum&property=amount` returns JSON with `series` array where `series[0].data` contains objects with `date` and `value` keys
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Purchase%20Completed&measure=sum` (no property) returns status 400 with JSON containing `error`
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page%20Viewed&measure=total_events` returns 200 (regression — existing measures still work)
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page%20Viewed&measure=unique_users` returns 200 (regression — existing measures still work)

## Risks and open questions

- **SQLite `json_extract` on TEXT column**: Properties are stored as a JSON string in a TEXT column. SQLite's `json_extract()` works on TEXT values containing valid JSON, which is guaranteed by the ingestion endpoint (it `JSON.stringify`s the properties). However, performance on large datasets depends on SQLite's ability to parse JSON inline — no index acceleration is possible. For the sample data scale (10K events), this is not a concern.
- **Numeric type detection heuristic**: Properties stored via `JSON.stringify` preserve JavaScript number types as JSON numbers, so `typeof(json_extract(...))` reliably returns `'integer'` or `'real'` for numeric values. The risk is properties with mixed types (some events store `"100"` as a string, others store `100` as a number) — the spec says to "sample property values," so majority-rules or any-numeric-means-numeric are both reasonable. The plan uses a strict approach: only classify as `"number"` if all sampled non-null values are numeric.
- **`json_extract` path with dots in key names**: If a property key contains a dot (e.g., `"page.name"`), `json_extract(properties, '$.page.name')` would traverse nested objects. The ingestion API stores flat key-value pairs, so this is unlikely, but the implementation should use `json_extract(properties, '$.' || key)` which works for simple keys. If dot-containing keys become an issue, the path would need quoting.
