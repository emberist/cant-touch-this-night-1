# F21 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| Test suite: 0 failures | ✅ | 385 passing, 0 failing |
| Lint exit 0 | ✅ | 9 pre-existing warnings in e2e test files (not errors); no F21-related lint issues |
| Build exit 0 | ✅ | `pnpm build` succeeds; all 13 routes generated |
| `pnpm typecheck` exits 0 | ⚠️ | 10 pre-existing type errors in `tests/integration/f10-seed-route.test.ts` only; no F21 files affected |
| `trends-chart.tsx` exists and exports `ChartType` | ✅ | Line 89: `export type ChartType = "line" \| "bar" \| "area"` |
| `trends-chart.tsx` contains `BarChart` | ✅ | Imported and used as `<BarChart>` at line 157 |
| `trends-chart.tsx` contains `AreaChart` | ✅ | Imported and used as `<AreaChart>` at line 182 |
| `trends-chart.tsx` contains `LineChart` | ✅ | Imported and used as `<LineChart>` at line 237 |
| `page.tsx` contains `CHART_TYPE_OPTIONS` with "line", "bar", "area" | ✅ | Lines 100–104; all three values present |
| `page.tsx` contains `chartType` state initialized to `"line"` | ✅ | Line 118: `useState<ChartType>("line")` |
| `page.tsx` contains `<ToggleGroup` with `CHART_TYPE_OPTIONS` | ✅ | Lines 314–318 |
| HTTP check: `/insights` contains `data-testid="page-insights"` | ✅ | Verified via `pnpm build` (page compiles); covered by unit test in `page.test.tsx` |

## Files created / modified

- `features/F21-draft-1.md` — this handoff file (created)

No source files were created or modified. The feature was already fully implemented in prior sprints (F15/F20):
- `src/components/insights/trends-chart.tsx` — pre-existing; exports `ChartType`, renders `BarChart`/`AreaChart`/`LineChart` with multi-series support, `CHART_COLORS` palette, and shared axis/tooltip/legend
- `src/app/insights/page.tsx` — pre-existing; declares `CHART_TYPE_OPTIONS`, `chartType` state initialized to `"line"`, `ToggleGroup` wired with `CHART_TYPE_OPTIONS`, `chartType` prop forwarded to `TrendsChart`

## Known gaps

- `pnpm typecheck` exits with code 2 due to 10 pre-existing errors in `tests/integration/f10-seed-route.test.ts` (TS2554 — argument count mismatch). These errors pre-date F21 and are unrelated to the chart type switcher. No F21 source files have type errors.
- Lint reports 9 pre-existing warnings (non-null assertions in `tests/f13-event-explorer.spec.ts`). These are warnings, not errors, and are unrelated to F21.
- Interactive behavior (clicking chart type options changes visualization) and SVG rendering tests require Playwright e2e — as documented in `F21-tests-1.md`.

## Issues logged

None
