# F21 Plan

## Acceptance criteria
- [ ] Three chart type options are available
- [ ] Switching chart type changes the visualization
- [ ] All chart types display data correctly with proper axes and labels
- [ ] All chart types work with breakdown series (multiple series)
- [ ] Default is line chart
- [ ] Tooltips and legend work across all chart types

## Dependencies
This feature builds on:
- **F15** (Insights page with event selector, measure toggle, date range picker, granularity toggle, and line chart) — the base Insights page and TrendsChart component
- **F20** (Break-down-by dropdown with multi-series chart, legend, and colored lines) — multi-series rendering in TrendsChart

Key files that are imported or extended:
- `src/app/insights/page.tsx` — Insights page with controls
- `src/components/insights/trends-chart.tsx` — TrendsChart component with chart rendering
- `src/lib/types/api.ts` — TrendsSeries type used by chart

## Current state — already implemented

F21 was implemented as part of earlier sprints (F15/F20). The full feature already exists:

1. **`ChartType` type** exported from `src/components/insights/trends-chart.tsx:89` — `"line" | "bar" | "area"`
2. **`CHART_TYPE_OPTIONS`** constant in `src/app/insights/page.tsx:100-104` — Line, Bar, Area options
3. **`chartType` state** in InsightsPage, initialized to `"line"` (page.tsx:118)
4. **ToggleGroup control** for chart type selection (page.tsx:311-319) with "Chart type" label
5. **`chartType` prop** passed to TrendsChart (page.tsx:410, 423)
6. **Three chart renderers** in TrendsChart:
   - Bar chart using `BarChart` + `Bar` from recharts (trends-chart.tsx:157-180)
   - Area chart using `AreaChart` + `Area` with gradient fills (trends-chart.tsx:182-231)
   - Line chart as default using `LineChart` + `Line` (trends-chart.tsx:233-257)
7. **Multi-series support** — all three chart types iterate over `series.map()` rendering one element per series
8. **Consistent styling** — shared `commonAxisProps` (grid, axes, tooltip, legend) used across all chart types
9. **10-color palette** (`CHART_COLORS`) shared across all chart types

## Files to create or modify
No files need to be created or modified — the feature is complete.

## Implementation order
No implementation steps required. The sprint contract below verifies the existing implementation.

## Sprint contract

- [ ] Type check: `pnpm typecheck` exits 0
- [ ] Lint check: `pnpm lint` exits 0
- [ ] Build check: `pnpm build` exits 0
- [ ] Test suite: `pnpm test` exits with 0 failures
- [ ] File `src/components/insights/trends-chart.tsx` exists and exports `ChartType`
- [ ] File `src/components/insights/trends-chart.tsx` contains `BarChart` (recharts Bar chart import/usage)
- [ ] File `src/components/insights/trends-chart.tsx` contains `AreaChart` (recharts Area chart import/usage)
- [ ] File `src/components/insights/trends-chart.tsx` contains `LineChart` (recharts Line chart import/usage)
- [ ] File `src/app/insights/page.tsx` contains `CHART_TYPE_OPTIONS` with "line", "bar", and "area" values
- [ ] File `src/app/insights/page.tsx` contains `chartType` state initialized to `"line"` (default is line chart)
- [ ] File `src/app/insights/page.tsx` contains `<ToggleGroup` with `CHART_TYPE_OPTIONS` (chart type switcher UI control)
- [ ] HTTP check: start dev server, GET `http://localhost:3000/insights` contains `data-testid="page-insights"`

## Risks and open questions
None. The feature is fully implemented and verified through code inspection. All six acceptance criteria are satisfied by the existing code in `src/components/insights/trends-chart.tsx` and `src/app/insights/page.tsx`.
