# F20 Plan

## Acceptance criteria

- [ ] "Break down by" dropdown appears and is populated with property keys
- [ ] Selecting a property renders multiple colored series on the chart
- [ ] A legend shows property value names with corresponding colors
- [ ] Selecting "None" reverts to a single series
- [ ] Tooltip shows all series values on hover
- [ ] Breakdowns work with all measure types

## Dependencies

Completed features this builds on:

- F15 (Insights page with event selector, measure toggle, date range, granularity, chart types)
- F18 (numeric aggregation measure selector and property dropdown on Insights page)
- F19 (trends API breakdown support via `breakdownBy` query param)

Exact files that will be imported or extended:

- `src/app/insights/page.tsx` — the Insights page component to add the breakdown dropdown and wire `breakdownBy` into the fetch call
- `src/app/api/events/properties/route.ts` — already returns `PropertyMeta[]` with `key` and `type`; no changes needed
- `src/app/api/trends/route.ts` — already accepts `breakdownBy` param (F19); no changes needed
- `src/components/insights/trends-chart.tsx` — already supports multi-series rendering with legend, colors, and tooltips; no changes needed
- `src/lib/types/api.ts` — `TrendsQueryParams.breakdownBy` already defined; `PropertyMeta` already defined; no changes needed

## Files to create or modify

- MODIFY `src/app/insights/page.tsx` — add `breakdownBy` state, "Break down by" dropdown populated from `properties` (all types, not just numeric), pass `breakdownBy` to the trends fetch, clear breakdown when event changes

## Implementation order

1. **Add `breakdownBy` state to `InsightsPage`** — Add `const [breakdownBy, setBreakdownBy] = useState<string>("")` alongside existing state declarations. Reset `breakdownBy` to `""` inside the existing `useEffect` that runs when `selectedEvent` changes (where `setSelectedProperty("")` already lives).

2. **Add "Break down by" dropdown to the controls card** — After the "Chart type" control group (around line 307), add a new `<div>` with `<ControlLabel>Break down by</ControlLabel>` and a `<select>` element. The select should have a `"None"` option (value `""`) and map over `properties` (all properties — both string and number types, unlike the numeric property selector which filters to `type === "number"`). Bind to `breakdownBy` / `setBreakdownBy`.

3. **Wire `breakdownBy` into the fetch call** — In the `fetchTrends` callback, after the existing `params.set("property", ...)` block, add: `if (breakdownBy) { params.set("breakdownBy", breakdownBy); }`. Add `breakdownBy` to the dependency array of `useCallback`.

4. **Verify multi-series rendering** — No code changes needed in `trends-chart.tsx`. The chart already: renders multiple `<Line>`, `<Bar>`, or `<Area>` elements from the `series` array; shows a `<Legend>` when `series.length > 1`; assigns colors from `CHART_COLORS`; and shows all series values in the `<Tooltip>`. Confirm this works end-to-end by running the dev server.

## Sprint contract

- [ ] Test suite passes: `pnpm run test` exits 0 with 0 failures
- [ ] Lint passes: `pnpm run lint` exits 0
- [ ] Type check passes: `pnpm run typecheck` exits 0
- [ ] Build passes: `pnpm run build` exits 0
- [ ] HTTP check: `GET http://localhost:3000/insights` contains `Break down by`
- [ ] HTTP check: `GET http://localhost:3000/insights` contains `<select` (the breakdown dropdown is a select element)
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page+Viewed&startDate=2026-03-15&endDate=2026-04-14&breakdownBy=page` returns JSON with `"series"` array with length > 1 (multi-series response works end-to-end)
- [ ] HTTP check: `GET http://localhost:3000/api/trends?eventName=Page+Viewed&startDate=2026-03-15&endDate=2026-04-14` (no breakdownBy) returns JSON with `"series"` array with length === 1 (no regression on single-series)

## Risks and open questions

- **Interaction between breakdown and numeric property selector**: When a numeric measure (sum/avg/min/max) is selected together with a breakdown, both `property` and `breakdownBy` are sent. The F19 API already handles this combination correctly — the breakdown splits the numeric aggregation by the breakdown property. No special UI gating is needed; both controls are independently valid.
- **Breakdown with "None" vs empty string**: The API ignores `breakdownBy` when it's absent or empty. Setting `breakdownBy=""` in URLSearchParams would send `breakdownBy=` which the API treats as no breakdown. Using `if (breakdownBy)` before `params.set` ensures the param is only sent when a property is actually selected, matching API expectations.
