# F19 Plan

## Acceptance criteria

- [ ] Specifying a breakdown property returns multiple named series
- [ ] Each series is named after the property value it represents
- [ ] Top N values are shown individually, remainder grouped as "Other"
- [ ] Breakdowns work with total events measure
- [ ] Breakdowns work with unique users measure
- [ ] Breakdowns work with numeric aggregation measures
- [ ] Without a breakdown parameter, the response is unchanged (single series)

## Dependencies

Completed features this builds on: F14 (trends API), F16 (numeric aggregation measures).

Exact files that will be imported or extended:

- `src/app/api/trends/route.ts` — the GET handler to extend with `breakdownBy` logic
- `src/lib/types/api.ts` — `TrendsQueryParams.breakdownBy` already defined (no changes needed)
- `src/lib/constants.ts` — `BREAKDOWN_TOP_N = 10` already defined (no changes needed)

## Files to create or modify

- MODIFY `src/app/api/trends/route.ts` — add `breakdownBy` parameter parsing, top-N value discovery query, per-value series computation for all measure types, and "Other" rollup series
- CREATE `src/app/api/trends/route.f19.test.ts` — unit tests for breakdown behavior

## Implementation order

1. **Add top-N value discovery query to `route.ts`** — After existing parameter parsing, read the `breakdownBy` query param. When present, run a SQL query that finds the top N distinct values for `json_extract(properties, '$.' || ?)` within the matching event name and date range, ordered by occurrence count descending, limited to `BREAKDOWN_TOP_N`. Store these as `topValues: string[]`.

2. **Add breakdown branch for `total_events` measure** — When `breakdownBy` is set and measure is `total_events`, run a single SQL query that groups by both time bucket AND property value, filtering to only the `topValues`. Build one `TrendsSeries` per value from the results. Then run a second query for events NOT in `topValues` (or with null/missing property) to build the "Other" series. Gap-fill all series.

3. **Add breakdown branch for `unique_users` measure** — Same pattern as step 2 but using `COUNT(DISTINCT COALESCE(e.user_id, im.user_id, e.device_id))` with the `LEFT JOIN identity_mappings` join. Group by bucket AND property value.

4. **Add breakdown branch for numeric aggregation measures (sum/average/min/max)** — Same pattern as step 2 but using the existing `sqlAgg` expression and `numericFilter`. Group by bucket AND property value.

5. **Wire up the response** — When `breakdownBy` is set, return multiple `TrendsSeries` entries (one per top value + one "Other") instead of the single series. When `breakdownBy` is absent, behavior is unchanged (single series named after eventName).

6. **Write tests in `route.f19.test.ts`** — Following the same isolation pattern as `route.f16.test.ts`:
   - Breakdown by string property returns multiple named series (one per top value)
   - Each series covers the full date range (gap-filled)
   - "Other" series appears when there are more values than BREAKDOWN_TOP_N
   - Breakdown with total_events measure returns correct per-value counts
   - Breakdown with unique_users measure works correctly
   - Breakdown with sum measure on numeric property works correctly
   - No breakdownBy param returns single series (regression)
   - Series names match the property values they represent

## Sprint contract

- [ ] Test suite passes: `bun run test` exits 0 with 0 failures
- [ ] Lint passes: `bun run lint` exits 0
- [ ] Type check passes: `bun run typecheck` exits 0
- [ ] Build passes: `bun run build` exits 0
- [ ] File `src/app/api/trends/route.f19.test.ts` exists
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page+Viewed&startDate=2026-03-15&endDate=2026-04-14&breakdownBy=page` returns 200 with response containing `"series"` array with length > 1
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page+Viewed&startDate=2026-03-15&endDate=2026-04-14` (no breakdownBy) returns 200 with response containing `"series"` array with length === 1
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Purchase+Completed&measure=sum&property=amount&startDate=2026-03-15&endDate=2026-04-14&breakdownBy=plan` returns 200 with response containing `"series"` array with length > 1

## Risks and open questions

- **"Other" series semantics for `average`/`min`/`max`**: When the "Other" bucket aggregates multiple property values, the average/min/max is computed across all non-top-N events together (not averaged per-value then averaged again). This is the natural SQL behavior and matches what analysts would expect ("what's the average for everything else?").
- **Null/missing property values**: Events where the breakdown property is missing or null should be included in the "Other" series, not silently dropped. This ensures the sum of all series equals the non-breakdown total for `total_events`.
