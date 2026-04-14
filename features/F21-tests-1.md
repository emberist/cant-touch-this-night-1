# F21 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/components/insights/trends-chart.f21.test.ts` — covers TrendsChart module exports, chart type implementations (BarChart/AreaChart/LineChart), default prop, multi-series support, and shared axis/tooltip
- `src/app/insights/page.f21.test.tsx` — covers CHART_TYPE_OPTIONS constant, chartType state default, ToggleGroup wiring, chartType prop forwarded to TrendsChart, initial render labels, and regression guards

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `trends-chart.tsx` exists and exports `ChartType` | `trends-chart.f21.test.ts` | `source file exports the ChartType type` |
| `ChartType` includes all three values | `trends-chart.f21.test.ts` | `ChartType includes "line"/"bar"/"area" value` (3 tests) |
| `trends-chart.tsx` contains `BarChart` | `trends-chart.f21.test.ts` | `source file uses BarChart (recharts bar chart)` |
| `trends-chart.tsx` contains `AreaChart` | `trends-chart.f21.test.ts` | `source file uses AreaChart (recharts area chart)` |
| `trends-chart.tsx` contains `LineChart` | `trends-chart.f21.test.ts` | `source file uses LineChart (recharts line chart)` |
| Default chart type is line | `trends-chart.f21.test.ts` | `source file defaults chartType prop to "line"` |
| All chart types work with multiple series | `trends-chart.f21.test.ts` | `source file maps over series for Bar chart rendering` |
| `CHART_COLORS` palette used | `trends-chart.f21.test.ts` | `source file uses CHART_COLORS palette for series coloring` |
| Legend shown for multi-series | `trends-chart.f21.test.ts` | `source file conditionally shows Legend for multi-series (series.length > 1)` |
| Tooltip and axes present across types | `trends-chart.f21.test.ts` | `source file uses XAxis / YAxis / Tooltip` (3 tests) |
| `page.tsx` declares `CHART_TYPE_OPTIONS` with line/bar/area | `page.f21.test.tsx` | `CHART_TYPE_OPTIONS has exactly three entries (line, bar, area)` + 3 value tests |
| `chartType` state initialized to `"line"` | `page.f21.test.tsx` | `source file initializes chartType state to "line"` |
| `<ToggleGroup` present with `CHART_TYPE_OPTIONS` | `page.f21.test.tsx` | `source file passes CHART_TYPE_OPTIONS to a ToggleGroup` |
| `chartType` prop forwarded to `TrendsChart` | `page.f21.test.tsx` | `source file passes chartType prop to TrendsChart` |
| "Chart type" label in initial render | `page.f21.test.tsx` | `initial render contains a "Chart type" label` |
| "Line", "Bar", "Area" labels in initial render | `page.f21.test.tsx` | `initial render contains "Line"/"Bar"/"Area" chart type option` (3 tests) |
| Regression: existing controls unaffected | `page.f21.test.tsx` | 5 regression tests (Total Events, Unique Users, Daily, Weekly, Break down by) |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`pnpm typecheck` exits 0** — compiler check, not a unit test
- **`pnpm lint` exits 0** — linter check, not a unit test
- **`pnpm build` exits 0** — build tool check, not a unit test
- **HTTP check: GET `http://localhost:3000/insights` contains `data-testid="page-insights"`** — requires a running dev server; covered by existing `page.test.tsx` (`renders an element with data-testid="page-insights"`) and Playwright e2e tests
- **Switching chart type changes the visualization** — requires interactive DOM (click events + re-render); belongs in Playwright e2e tests
- **All chart types display data correctly with proper axes and labels** — requires SVG rendering via a real browser; belongs in Playwright e2e tests
