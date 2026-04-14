# F15 Plan

## Acceptance criteria
- [ ] Event selector is populated with event names from the database
- [ ] Selecting an event displays a time series chart
- [ ] "Total Events" and "Unique Users" measures produce visibly different values
- [ ] Date range presets (7d, 30d, 90d) work
- [ ] Custom date range inputs work
- [ ] Daily and weekly granularity toggle works
- [ ] Chart has proper axis labels, tooltips, and grid
- [ ] Loading indicator displays while data is loading
- [ ] Default view is last 30 days, daily

## Dependencies

Completed features this builds on:
- **F1** (data contracts) — types at `src/lib/types/api.ts` (`TrendsQueryParams`, `TrendsResponse`, `TrendsSeries`, `TrendsDataPoint`, `TrendsMeasure`, `TrendsGranularity`, `EventNamesResponse`)
- **F2** (shared constants) — `src/lib/constants.ts` (`DATE_RANGE_PRESETS`, `DEFAULT_DATE_RANGE_DAYS`)
- **F9** (page structure) — placeholder at `src/app/insights/page.tsx`
- **F12** (event names API) — `GET /api/events/names` at `src/app/api/events/names/route.ts`
- **F14** (trends API) — `GET /api/trends` at `src/app/api/trends/route.ts`

Patterns adopted from:
- **F13** (Event Explorer UI) — `src/app/events/page.tsx` for client-side data fetching, loading/error/empty states, styling conventions

## Files to create or modify

- MODIFY `package.json` — add `recharts` dependency (via install command)
- CREATE `src/components/insights/trends-chart.tsx` — Recharts line chart wrapper accepting `TrendsSeries[]`, rendering axes, tooltip, grid
- MODIFY `src/app/insights/page.tsx` — replace placeholder with full Insights page: event selector dropdown, measure toggle (Total Events / Unique Users), date range presets + custom date inputs, granularity toggle (Daily / Weekly), loading/error/empty states, and the TrendsChart component

## Implementation order

1. **Install recharts** — run `bun add recharts` to add the charting library. Recharts is a React-native charting library built on D3 with declarative components, ideal for Next.js/React 19.

2. **Create `src/components/insights/trends-chart.tsx`** — A `"use client"` component that:
   - Accepts `series: TrendsSeries[]` and optional `loading: boolean` props
   - Renders a Recharts `ResponsiveContainer` > `LineChart` with:
     - `XAxis` with date labels (formatted as "Mar 15" style)
     - `YAxis` with numeric values (abbreviated: 1.2K)
     - `CartesianGrid` with dashed subtle lines
     - `Tooltip` showing exact date and value on hover
     - One `Line` per series entry (supporting future multi-series)
   - Uses the project's zinc-based Tailwind color palette for consistency

3. **Modify `src/app/insights/page.tsx`** — Replace the placeholder with a `"use client"` page containing:
   - **State**: `selectedEvent`, `measure` (default `total_events`), `startDate`/`endDate` (default last 30 days), `granularity` (default `daily`), `eventNames[]`, `series: TrendsSeries[]`, `loading`, `error`
   - **On mount**: fetch `/api/events/names` to populate the event selector
   - **On parameter change**: when `selectedEvent` is set and any control changes, fetch `/api/trends?eventName=...&measure=...&startDate=...&endDate=...&granularity=...` and update `series`
   - **Controls UI** (top of page):
     - Event selector: `<select>` dropdown with "Select an event..." placeholder + all event names
     - Measure toggle: button group with "Total Events" and "Unique Users", visually indicating active selection
     - Date range presets: button group for "7d", "30d", "90d" (from `DATE_RANGE_PRESETS`), plus two `<input type="date">` for custom start/end
     - Granularity toggle: button group for "Daily" and "Weekly"
   - **Chart area**: renders `<TrendsChart series={series} loading={loading} />`
   - **States**:
     - Before event selected: empty state prompting "Select an event to view trends"
     - Loading: spinner overlay or indicator
     - Error: user-friendly message with retry button
     - Data loaded: the chart renders
   - Preserve `data-testid="page-insights"` on the heading for existing tests
   - Follow the Event Explorer's styling patterns: Tailwind dark mode, zinc palette, rounded cards, consistent spacing

## Sprint contract

- [ ] Test suite → 0 failures (`bun run test`)
- [ ] Linter → exit 0 (`bun run lint`)
- [ ] Type check → exit 0 (`bun run typecheck`)
- [ ] Build → exit 0 (`bun run build`)
- [ ] File `src/components/insights/trends-chart.tsx` exists and exports a `TrendsChart` component
- [ ] File `src/app/insights/page.tsx` exists and is a client component (`"use client"` directive)
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `data-testid="page-insights"`
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `Select an event` (empty state prompt)
- [ ] HTTP check: GET `http://localhost:3000/api/events/names` returns JSON with `names` array (dependency still works)
- [ ] HTTP check: GET `http://localhost:3000/api/trends?eventName=Page%20Viewed&measure=total_events&granularity=daily` returns JSON with `series` array (dependency still works)

## Risks and open questions

- **Recharts + React 19 + Next.js 16 compatibility**: Recharts historically lags behind React major versions. If recharts does not support React 19, the fallback plan is to use `lightweight-charts` or a raw SVG/canvas approach. The developer should verify the install succeeds without peer dependency errors.
- **SSR hydration**: Recharts uses browser APIs (SVG measurement). The chart component must be a client component and may need a `typeof window !== "undefined"` guard or dynamic import with `ssr: false` if hydration mismatches occur.
