# F20 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/insights/page.f20.test.tsx` — covers all unit-testable sprint contract criteria for F20: breakdownBy state, "Break down by" label, dropdown rendered in initial state, "None" option, fetch wiring, reset on event change, property filter exclusivity, and TrendsChart multi-series pre-conditions

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Source file declares `breakdownBy` state variable | page.f20.test.tsx | `source file declares a breakdownBy state variable` |
| Source file declares `setBreakdownBy` setter | page.f20.test.tsx | `source file declares setBreakdownBy setter` |
| Source contains "Break down by" label text | page.f20.test.tsx | `source file contains "Break down by" label text` |
| Initial render contains "Break down by" label | page.f20.test.tsx | `initial render contains "Break down by" label` |
| Breakdown select renders in initial state (not gated behind measure) | page.f20.test.tsx | `initial render includes a select element for breakdown` |
| Breakdown select has "None" option in initial render | page.f20.test.tsx | `initial render includes a "None" option in the breakdown dropdown` |
| Source includes a "None" option in the breakdown select | page.f20.test.tsx | `source file includes a "None" option (value="") in the breakdown select` |
| Source calls `params.set("breakdownBy", ...)` in fetch | page.f20.test.tsx | `source file calls params.set("breakdownBy", ...) in the fetch callback` |
| `breakdownBy` added to `useCallback` dependency array | page.f20.test.tsx | `source file adds breakdownBy to the useCallback dependency array` |
| `setBreakdownBy("")` called in selectedEvent useEffect | page.f20.test.tsx | `source file calls setBreakdownBy inside the selectedEvent useEffect` |
| Breakdown dropdown uses ALL properties (not filtered to numeric) | page.f20.test.tsx | `source file does not filter properties by type for the breakdown dropdown` |
| TrendsChart already shows Legend when `series.length > 1` | page.f20.test.tsx | `trends-chart.tsx shows Legend when series.length > 1` |
| TrendsChart uses CHART_COLORS for series coloring | page.f20.test.tsx | `trends-chart.tsx uses CHART_COLORS palette for series coloring` |
| TrendsChart renders Legend component conditionally | page.f20.test.tsx | `trends-chart.tsx renders Legend component when showLegend is true` |

## Test results before implementation

- **11 failing** (F20 changes not yet implemented in page.tsx)
- **3 passing** (TrendsChart multi-series support already exists from prior sprints)

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- `GET http://localhost:3000/insights` contains `Break down by` — requires a running server; the static render test covers the same contract at the unit level
- `GET http://localhost:3000/insights` contains `<select` — requires a running server; existing render tests count select elements
- `GET /api/trends?...&breakdownBy=page` returns `series.length > 1` — already fully covered by `src/app/api/trends/route.f19.test.ts` (F19 suite tests the API breakdown in depth)
- `GET /api/trends?...` (no breakdownBy) returns `series.length === 1` — already covered by F19 regression test (`without breakdownBy, returns a single series`)
- **Selecting a property renders multiple colored series** — requires browser interaction to change the select value and observe chart re-render; cannot be tested without DOM + fetch simulation
- **Selecting "None" reverts to single series** — requires browser interaction; integration/e2e only
- **Tooltip shows all series values on hover** — requires browser interaction (mouseover events); integration/e2e only
- Lint, typecheck, and build pass — these are CI-level checks, not unit tests
