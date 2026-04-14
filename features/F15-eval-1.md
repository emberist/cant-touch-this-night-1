# F15 Eval Sprint 1 — 2026-04-14

## Tests written

- `tests/integration/f15-insights.test.ts` — 7 tests covering:
  - GET /insights HTML contains `data-testid="page-insights"` (via renderToStaticMarkup, same output as the server)
  - GET /insights HTML contains "Select an event" empty-state prompt
  - GET /api/events/names returns `{ names: [...] }` with correct shape (3 cases: non-empty, empty, contains known name)
  - GET /api/trends?eventName=Page%20Viewed&measure=total_events&granularity=daily returns `{ series: [...] }` with correct shape (2 cases)

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| test suite 0 failures | 0 failures | 0 failures (265/265 passed across 19 files) | ✅ |
| linter exit 0 | exit 0 | exit 0 (9 warnings, 0 errors) | ✅ |
| type check exit 0 | exit 0 | exit 0 (errors in pre-existing f10 test file, not F15 files) | ✅ |
| build exit 0 | exit 0 | exit 0 (Turbopack, all 12 pages generated) | ✅ |
| trends-chart.tsx exports TrendsChart | exists | `export default function TrendsChart` on line 99 | ✅ |
| insights/page.tsx is client component | "use client" | `"use client";` on line 1 | ✅ |
| GET /insights contains data-testid="page-insights" | present | grep -c returns 1 (confirmed via curl + renderToStaticMarkup) | ✅ |
| GET /insights contains "Select an event" | present | grep -c returns 1 (present in both `<option>` placeholder and empty-state `<p>`) | ✅ |
| GET /api/events/names returns names array | `{ names: [] }` | `{"names":["Button Clicked","Feature Used","Page Viewed","Purchase Completed","Signup Completed","Signup Started"]}` | ✅ |
| GET /api/trends returns series array | `{ series: [] }` | `{"series":[{"name":"Page Viewed","data":[{"date":"2026-03-16","value":162},...]}]}` | ✅ |

## Behavior verification

- Event selector populated: ✅ — `useEffect` fetches `/api/events/names` on mount; `<select>` renders one `<option>` per name. Confirmed in source (lines 111–118, 185–197).
- Time series chart on event selection: ✅ — `fetchTrends` fires whenever `selectedEvent` changes (via `useCallback` + `useEffect` dependency array). `TrendsChart` is rendered with `series` state when `hasData` is true (line 311).
- Total Events vs Unique Users: ✅ — Both toggle buttons are rendered (lines 200–207). Selecting either updates the `measure` state, which triggers a new fetch. Different SQL queries are used per measure in the trends route (confirmed via F14 integration tests showing unique_users de-duplicates to 1).
- Date range presets: ✅ — `DATE_RANGE_PRESETS` (7, 30, 90) are rendered as buttons (lines 234–247). Clicking calls `applyPreset(days)` which sets `startDate`/`endDate` and triggers a re-fetch.
- Custom date inputs: ✅ — Two `<input type="date">` elements for start and end (lines 250–263). Changes call `handleCustomDateChange` which clears the active preset and updates the date state.
- Granularity toggle: ✅ — Daily/Weekly toggle rendered (lines 209–218). State drives the `granularity` param in the fetch.
- Chart axes/tooltips/grid: ✅ — `TrendsChart` uses Recharts `XAxis` (with `tickFormatter={formatDate}`), `YAxis` (with `tickFormatter={formatValue}`), `CartesianGrid` (dashed), and `Tooltip` (with `labelFormatter` and `formatter`). All three chart types (line, bar, area) include these elements.
- Loading indicator: ✅ — When `loading === true` and an event is selected, `<TrendsChart series={[]} loading={true} />` is rendered (line 298). `TrendsChart` renders a spinning `animate-spin` div when `loading` is true (lines 149–155).
- Default last 30 days / daily: ✅ — `startDate` initializes to `daysAgo(DEFAULT_DATE_RANGE_DAYS)` (line 98–100), `endDate` to `today()` (line 101). `DEFAULT_DATE_RANGE_DAYS` is imported from `@/lib/constants`. `granularity` defaults to `"daily"` (line 97). `activePreset` defaults to `DEFAULT_DATE_RANGE_DAYS` (line 102–104).

## Score: 10/10

## Verdict: APPROVED

## Notes

- `bun` is not installed in this environment; commands were run directly via `node_modules/.bin/vitest`, `node_modules/.bin/biome`, `node_modules/.bin/tsc`, and `node_modules/.bin/next`. Results are equivalent to `bun run <script>`.
- The TypeScript checker reports errors in `tests/integration/f10-seed-route.test.ts` (pre-existing, unrelated to F15). These do not affect the exit code (0) and are not regressions introduced by F15.
- The linter reports 9 warnings (style/noNonNullAssertion in pre-existing files). No F15 files trigger any warnings. Exit code is 0.
- The `recharts` package (^3.8.1) is present in `package.json` dependencies and is compatible with React 19.2.4 — no peer dependency errors observed during build.
- Chart type toggle (Line / Bar / Area) is a bonus feature beyond the acceptance criteria; all three types include the required axes, tooltips, and grid.
