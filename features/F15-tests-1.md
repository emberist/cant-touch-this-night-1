# F15 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/components/insights/trends-chart.test.ts` — verifies the TrendsChart component exports a default function
- `src/app/insights/page.test.tsx` — verifies InsightsPage is a "use client" component and renders the correct structural content in its initial (no-event-selected) state

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `src/components/insights/trends-chart.tsx` exports a `TrendsChart` component | `trends-chart.test.ts` | `TrendsChart > has a default export that is a function (React component)` |
| `src/app/insights/page.tsx` is a client component (`"use client"` directive) | `page.test.tsx` | `InsightsPage file structure > contains a "use client" directive at the top of the file` |
| `data-testid="page-insights"` is present in the render | `page.test.tsx` | `InsightsPage component > renders an element with data-testid="page-insights"` |
| `InsightsPage` exports a default function | `page.test.tsx` | `InsightsPage component > exports a default function component` |
| Empty state contains "Select an event" when no event is chosen | `page.test.tsx` | `InsightsPage empty state > renders a prompt containing "Select an event" when no event is chosen` |
| Measure option "Total Events" is rendered | `page.test.tsx` | `InsightsPage measure controls > renders a "Total Events" measure option` |
| Measure option "Unique Users" is rendered | `page.test.tsx` | `InsightsPage measure controls > renders a "Unique Users" measure option` |
| Granularity option "Daily" is rendered | `page.test.tsx` | `InsightsPage granularity controls > renders a "Daily" granularity option` |
| Granularity option "Weekly" is rendered | `page.test.tsx` | `InsightsPage granularity controls > renders a "Weekly" granularity option` |
| 7-day date range preset button is rendered | `page.test.tsx` | `InsightsPage date range presets > renders a 7-day preset button` |
| 30-day date range preset button is rendered | `page.test.tsx` | `InsightsPage date range presets > renders a 30-day preset button` |
| 90-day date range preset button is rendered | `page.test.tsx` | `InsightsPage date range presets > renders a 90-day preset button` |
| Custom date inputs (start/end) are rendered | `page.test.tsx` | `InsightsPage custom date inputs > renders at least two date inputs for custom start/end range` |

## Current failure state (pre-implementation)

Running `npm run test` before F15 is implemented produces:
- `trends-chart.test.ts` — **suite error** (Cannot find module `./trends-chart`)
- `page.test.tsx` — **10 tests fail**, 2 tests pass (the two that check the placeholder still renders `InsightsPage` as a function with `data-testid="page-insights"`)

All failures are expected.

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP GET `/insights` contains `data-testid="page-insights"`** — requires a running Next.js server; covered by the unit test above as a regression guard.
- **HTTP GET `/insights` contains `Select an event`** — requires a running server; the unit test for the empty state covers the component-level behavior.
- **HTTP GET `/api/events/names` returns JSON `{ names: [] }`** — already covered by `src/app/api/events/names/route.test.ts`; this is a dependency regression check.
- **HTTP GET `/api/trends?eventName=...` returns `{ series: [] }`** — already covered by `src/app/api/trends/route.test.ts`; this is a dependency regression check.
- **Loading indicator behavior** — requires state transitions that do not occur in a synchronous `renderToStaticMarkup` render (effects never fire). Needs browser testing.
- **Chart rendering (Recharts)** — Recharts uses browser DOM/SVG APIs at render time; rendering the chart (when an event IS selected and data IS loaded) requires a DOM environment (jsdom or a real browser). The TrendsChart test intentionally omits rendering for this reason.
- **Selecting an event triggers a fetch and updates the chart** — interactive behavior, requires a browser or a full React testing environment with a mocked network layer.
- **Measure/granularity/date-range changes update the chart** — same reason as above.

## Notes for the generator

- **Recharts compatibility with React 19**: If `recharts` does not install cleanly (peer-dep errors against React 19), use `lightweight-charts` or a raw SVG/canvas approach instead. The unit tests are library-agnostic.
- **SSR safety**: If recharts is imported directly in `trends-chart.tsx` and causes a Node/jsdom crash during rendering (browser globals like `window.devicePixelRatio` accessed at render time), the generator must either (a) guard with `typeof window !== "undefined"`, or (b) use `next/dynamic(() => import('./trends-chart'), { ssr: false })` in the InsightsPage. The page unit tests render only the *initial state* (no event selected, chart not mounted), so they will not trigger recharts render — but the import itself must not crash.
- **Existing `pages.test.tsx` must keep passing**: The two tests in `src/app/insights/page.test.tsx` that pass against the current placeholder (`exports a default function component` and `renders an element with data-testid="page-insights"`) are regression guards. The F15 implementation must preserve `data-testid="page-insights"` and the function export.
