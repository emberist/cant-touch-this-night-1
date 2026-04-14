# F23 Plan

## Acceptance criteria

- [ ] Users can select 2–5 events as funnel steps
- [ ] "Add Step" adds a new step (up to 5)
- [ ] "Remove" removes a step (down to 2)
- [ ] Event dropdowns are populated from the database
- [ ] Clicking "Analyze" displays funnel results
- [ ] Funnel visualization clearly shows drop-off at each step
- [ ] Conversion rates are displayed between steps
- [ ] Overall conversion rate is displayed
- [ ] Date range selector works
- [ ] Loading indicator shows during computation

## Dependencies

Completed features this builds on:
- **F7/F8/F9** (Navigation + page structure) — sidebar already links to `/funnels`
- **F12** (Event names endpoint) — `GET /api/events/names` returns `EventNamesResponse`
- **F22** (Funnel API) — `POST /api/funnels` accepts `FunnelRequest`, returns `FunnelResponse`

Exact file paths that will be imported or extended:
- `src/lib/types/api.ts` — imports `FunnelRequest`, `FunnelResponse`, `FunnelStep`, `EventNamesResponse`
- `src/lib/constants.ts` — imports `FUNNEL_MIN_STEPS`, `FUNNEL_MAX_STEPS`, `DEFAULT_DATE_RANGE_DAYS`, `DATE_RANGE_PRESETS`
- `src/app/funnels/page.tsx` — the existing placeholder to replace

## Files to create or modify

- **MODIFY** `src/app/funnels/page.tsx` — Replace placeholder with full funnels UI (step builder, date range, analyze button, results display)
- **CREATE** `src/components/funnels/funnel-chart.tsx` — Funnel visualization component rendering horizontal bars with decreasing widths, step labels, counts, and conversion rate annotations

## Implementation order

1. **Create `src/components/funnels/funnel-chart.tsx`** — A presentational component that accepts `FunnelStep[]` and `overallConversion: number` as props. Renders a horizontal bar visualization where each step is a row with:
   - A colored bar whose width is proportional to step 1's count (100% width for step 1, proportionally narrower for subsequent steps)
   - Step number, event name, user count
   - Conversion rate label between consecutive steps (e.g., "42.5% converted")
   - Overall conversion rate displayed prominently at the bottom
   - Empty/no-data state when steps array is empty

2. **Modify `src/app/funnels/page.tsx`** — Replace the placeholder with the full page component:
   - Add `"use client"` directive
   - **State:** `steps` (string array, initialized with 2 empty strings), `startDate`, `endDate`, `activePreset`, `loading`, `error`, `result` (FunnelResponse | null), `eventNames`
   - **Event names fetch:** on mount, fetch `GET /api/events/names` to populate step dropdowns
   - **Step builder:** render a list of step slots, each with a numbered label and a `<select>` dropdown populated from `eventNames`. Include "Add Step" button (disabled when `steps.length >= FUNNEL_MAX_STEPS`) and a "Remove" button on each step (hidden when `steps.length <= FUNNEL_MIN_STEPS`)
   - **Date range controls:** reuse the same pattern as the Insights page — preset buttons (7d, 30d, 90d) + custom date inputs. Default: last 30 days
   - **Analyze button:** sends `POST /api/funnels` with the current steps (filtered to non-empty) and date range. Disabled when fewer than 2 steps have events selected. Sets loading state during fetch
   - **Results area:** when `result` is not null, render `<FunnelChart>`. Before analysis: show prompt text ("Define funnel steps and click Analyze"). During loading: show spinner. On error: show error banner with retry button
   - **Date helpers:** inline `toYMD`, `daysAgo`, `today` (same pattern as Insights page)
   - **Sub-components:** inline `ControlLabel` (same pattern as Insights page)

## Sprint contract

- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] Lint → exit 0 (`pnpm lint`)
- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] File `src/components/funnels/funnel-chart.tsx` exists and exports a default or named `FunnelChart` component
- [ ] File `src/app/funnels/page.tsx` contains `"use client"` directive
- [ ] File `src/app/funnels/page.tsx` imports from `@/lib/types/api` (uses `FunnelRequest` / `FunnelResponse`)
- [ ] File `src/app/funnels/page.tsx` imports from `@/lib/constants` (uses `FUNNEL_MIN_STEPS` or `FUNNEL_MAX_STEPS`)
- [ ] HTTP check: GET `http://localhost:3000/funnels` contains `data-testid="page-funnels"`
- [ ] HTTP check: GET `http://localhost:3000/funnels` contains text "Analyze" (the analyze button)
- [ ] HTTP check: GET `http://localhost:3000/funnels` contains text "Add Step" (the add step button)

## Risks and open questions

None. The funnel API (F22) is fully implemented and tested. The UI patterns are well-established from the Insights page (F15/F18/F20/F21). All required types and constants already exist. The funnel visualization is a straightforward horizontal bar chart that does not require Recharts — plain styled divs with width percentages are sufficient and keep the component simple.
