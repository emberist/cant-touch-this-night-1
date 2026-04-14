# F18 Plan

## Acceptance criteria

- [ ] All 6 measure options are available (Total Events, Unique Users, Sum, Avg, Min, Max)
- [ ] Selecting a numeric measure reveals a property dropdown
- [ ] The property dropdown only shows numeric properties
- [ ] Selecting a numeric measure + property updates the chart with the correct data
- [ ] String properties do not appear as options for numeric aggregation
- [ ] Switching back to Total Events or Unique Users hides the property dropdown

## Dependencies

Completed features this builds on:
- F15 — Insights page with event selector, measure toggle, date range picker, granularity toggle, and line chart (`src/app/insights/page.tsx`, `src/components/insights/trends-chart.tsx`)
- F16 — Trends API extended to support sum, average, min, max measures with `property` parameter (`src/app/api/trends/route.ts`)
- F17 — GET /api/events/properties endpoint returning property keys with detected string/number types (`src/app/api/events/properties/route.ts`)
- F1 — Data contracts (`src/lib/types/api.ts` — `TrendsMeasure`, `PropertyMeta`, `PropertyMetaResponse`)

Exact file paths that will be imported or extended:
- `src/app/insights/page.tsx` — the Insights page component (primary modification target)
- `src/lib/types/api.ts` — imports `TrendsMeasure`, `PropertyMeta`, `PropertyMetaResponse` (read-only, already has all needed types)
- `src/app/api/trends/route.ts` — the trends API (read-only, already supports `property` query param)
- `src/app/api/events/properties/route.ts` — the property metadata API (read-only, already returns `{ properties: PropertyMeta[] }`)

## Files to create or modify

- MODIFY `src/app/insights/page.tsx` — add 4 numeric measure options to `MEASURE_OPTIONS`, add state for properties list and selected property, fetch `/api/events/properties?eventName=X` when event changes, conditionally render property dropdown when numeric measure is active, pass `property` param to trends API fetch
- MODIFY `src/app/insights/page.test.tsx` — add tests verifying: all 6 measure labels are rendered, property dropdown is NOT rendered in initial state (no numeric measure selected)

## Implementation order

1. **Add numeric measure options to `MEASURE_OPTIONS` array** in `src/app/insights/page.tsx`. Add four new entries: `{ label: "Sum", value: "sum" }`, `{ label: "Average", value: "average" }`, `{ label: "Min", value: "min" }`, `{ label: "Max", value: "max" }`. The existing `ToggleGroup` component and `TrendsMeasure` type already support these values — no type changes needed.

2. **Add state for property metadata and selected property** in `InsightsPage` component. Add: `properties` (array of `PropertyMeta`, default `[]`), `selectedProperty` (string, default `""`). Import `PropertyMeta` and `PropertyMetaResponse` from `@/lib/types/api`.

3. **Fetch property metadata when event selection changes.** Add a `useEffect` that depends on `selectedEvent`. When `selectedEvent` is non-empty, fetch `/api/events/properties?eventName=${selectedEvent}` and update `properties` state. When event changes, also clear `selectedProperty` to avoid stale selection. When `selectedEvent` is empty, reset `properties` to `[]`.

4. **Add helper to determine if the current measure is a numeric aggregation.** A simple inline check: `const isNumericMeasure = measure === "sum" || measure === "average" || measure === "min" || measure === "max"`. Use this to conditionally render the property dropdown and to guard the API call.

5. **Render property dropdown conditionally.** In the controls card, after the Measure toggle group, add a new control block that only renders when `isNumericMeasure` is true. The dropdown (`<select>`) is populated with only the numeric properties: `properties.filter(p => p.type === "number")`. Include a placeholder "Select a property..." option with value `""`. Use the same styling as the event selector for visual consistency.

6. **Wire `property` parameter into the trends API fetch.** In the `fetchTrends` callback, when `isNumericMeasure` is true and `selectedProperty` is non-empty, add `property: selectedProperty` to the `URLSearchParams`. When `isNumericMeasure` is true but `selectedProperty` is empty, skip the fetch (return early, similar to the `!selectedEvent` guard). Add `selectedProperty` to the `useCallback` dependency array.

7. **Reset selected property when measure changes away from numeric.** When the user switches measure back to `total_events` or `unique_users`, clear `selectedProperty` to `""`. This can be done by adding a `useEffect` on `measure` or by wrapping the `setMeasure` call. The simplest approach: create a `handleMeasureChange` function that calls `setMeasure(v)` and, if the new value is not a numeric measure, also calls `setSelectedProperty("")`.

8. **Update `page.test.tsx` with new measure label assertions.** Add tests that verify the rendered HTML contains "Sum", "Average", "Min", and "Max" labels in addition to the existing "Total Events" and "Unique Users" checks. These use the same `renderToStaticMarkup` pattern already established.

## Sprint contract

- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] Lint → exit 0 (`pnpm lint`)
- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] File `src/app/insights/page.tsx` exists and contains `"sum"`, `"average"`, `"min"`, `"max"` measure values
- [ ] File `src/app/insights/page.tsx` contains `/api/events/properties` (fetches property metadata)
- [ ] File `src/app/insights/page.tsx` contains `selectedProperty` state variable
- [ ] HTTP check: GET `http://localhost:3000/insights` → response contains `Sum` and `Average` and `Min` and `Max` measure labels
- [ ] HTTP check: GET `http://localhost:3000/insights` → response contains `Total Events` and `Unique Users` (regression — existing measures still present)
- [ ] HTTP check: GET `http://localhost:3000/api/events/properties?eventName=Page%20Viewed` → response status 200, body contains `"properties"` (regression — property metadata endpoint still works)
- [ ] HTTP check: GET `http://localhost:3000/api/trends?eventName=Page%20Viewed&measure=sum&property=amount` → response status 200, body contains `"series"` (regression — numeric aggregation API still works)

## Risks and open questions

- The `MEASURE_OPTIONS` toggle group currently uses a `ToggleGroup` component with inline buttons. With 6 options (up from 2), the row may become wide. The developer should verify it wraps gracefully or consider a compact layout (e.g., a dropdown for the measure selector, or wrapping the toggle to two rows). The spec does not prescribe a specific UI pattern — a toggle group or a dropdown are both acceptable.
- When a numeric measure is selected but no property is chosen yet, the chart should show the empty/prompt state rather than making an API call without the required `property` param (which would return a 400 error). The developer must guard the fetch accordingly.
