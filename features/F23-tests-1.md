# F23 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/funnels/page.test.tsx` — file-content contracts ("use client", imports), component shape (data-testid, function export), initial-render presence of "Add Step" / "Analyze" / date presets / date inputs, and negative check that no funnel result data appears before Analyze is clicked
- `src/components/funnels/funnel-chart.test.tsx` — export contract, step names, step counts, conversion rates between steps, overall conversion (label + value), DOM ordering, empty-steps state, and two-step minimum funnel

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `src/app/funnels/page.tsx` contains `"use client"` directive | `src/app/funnels/page.test.tsx` | `FunnelsPage file structure > contains a "use client" directive at the top of the file` |
| `src/app/funnels/page.tsx` imports from `@/lib/types/api` | `src/app/funnels/page.test.tsx` | `FunnelsPage file structure > imports from @/lib/types/api` |
| `src/app/funnels/page.tsx` uses `FunnelRequest` or `FunnelResponse` | `src/app/funnels/page.test.tsx` | `FunnelsPage file structure > imports FunnelRequest or FunnelResponse from @/lib/types/api` |
| `src/app/funnels/page.tsx` imports from `@/lib/constants` | `src/app/funnels/page.test.tsx` | `FunnelsPage file structure > imports from @/lib/constants` |
| `src/app/funnels/page.tsx` uses `FUNNEL_MIN_STEPS` or `FUNNEL_MAX_STEPS` | `src/app/funnels/page.test.tsx` | `FunnelsPage file structure > uses FUNNEL_MIN_STEPS or FUNNEL_MAX_STEPS from constants` |
| `src/app/funnels/page.tsx` references `FunnelChart` | `src/app/funnels/page.test.tsx` | `FunnelsPage file structure > references the FunnelChart component` |
| Page renders `data-testid="page-funnels"` | `src/app/funnels/page.test.tsx` | `FunnelsPage component > renders an element with data-testid="page-funnels"` |
| Page is a function component | `src/app/funnels/page.test.tsx` | `FunnelsPage component > exports a default function component` |
| Initial render contains "Add Step" | `src/app/funnels/page.test.tsx` | `FunnelsPage step builder > renders an "Add Step" button in the initial state` |
| Initial render contains "Analyze" | `src/app/funnels/page.test.tsx` | `FunnelsPage analyze button > renders an "Analyze" button in the initial state` |
| Date range preset 7 days | `src/app/funnels/page.test.tsx` | `FunnelsPage date range presets > renders a 7-day preset button` |
| Date range preset 30 days | `src/app/funnels/page.test.tsx` | `FunnelsPage date range presets > renders a 30-day preset button` |
| Date range preset 90 days | `src/app/funnels/page.test.tsx` | `FunnelsPage date range presets > renders a 90-day preset button` |
| Custom date inputs (start + end) | `src/app/funnels/page.test.tsx` | `FunnelsPage custom date inputs > renders at least two date inputs for custom start/end range` |
| No result data before Analyze clicked | `src/app/funnels/page.test.tsx` | `FunnelsPage initial empty state > does not render funnel result data before Analyze is clicked` |
| `src/components/funnels/funnel-chart.tsx` exists and exports `FunnelChart` | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart export > exports a function component (default export)` |
| FunnelChart renders event name for each step | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart step names > renders the event name for step 1/2/last step` |
| FunnelChart renders user count for each step | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart step counts > renders the user count for step 1/2/last step` |
| Conversion rates displayed between steps | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart conversion rates between steps > renders the step-2 conversion rate / step-3 conversion rate` |
| Overall conversion rate label shown | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart overall conversion > renders an "overall" conversion label` |
| Overall conversion rate value shown | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart overall conversion > renders the overall conversion value (20%)` |
| overallConversion prop reflects in output | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart overall conversion > reflects a different overallConversion when prop changes` |
| Steps rendered in correct DOM order | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart step ordering > renders steps in order: step 1 before step 2 before step 3` |
| Empty state does not throw | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart empty state > renders without throwing when steps array is empty` |
| Empty state shows no step data | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart empty state > does not render sample step names when steps array is empty` |
| Two-step funnel (minimum valid) renders correctly | `src/components/funnels/funnel-chart.test.tsx` | `FunnelChart two-step funnel > renders both step names / renders the single inter-step conversion rate` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: GET `http://localhost:3000/funnels` contains `data-testid="page-funnels"`** — requires a running Next.js server; the unit test covers the same assertion via `renderToStaticMarkup`
- **HTTP check: GET `http://localhost:3000/funnels` contains text "Analyze"** — same reason; covered by unit test
- **HTTP check: GET `http://localhost:3000/funnels` contains text "Add Step"** — same reason; covered by unit test
- **"Add Step" adds a new step (up to 5) / "Remove" removes a step (down to 2)** — requires interactive state mutation (click events); needs a DOM environment (jsdom/Playwright) or a component test with `@testing-library/react`
- **Event dropdowns are populated from the database** — requires a live `GET /api/events/names` response; needs integration or e2e testing
- **Clicking "Analyze" displays funnel results** — requires user interaction + a live `POST /api/funnels` response
- **Funnel visualization clearly shows drop-off at each step** — visual/layout assertion; partially covered by unit tests (counts render), but full drop-off visualization (bar widths) requires a browser/DOM environment
- **Date range selector works (changes query params)** — requires user interaction with the date preset buttons and verifying the resulting API call
- **Loading indicator shows during computation** — requires async state transitions triggered by user interaction; needs jsdom or e2e
- **`pnpm typecheck` exits 0** — TypeScript compiler check; not a unit test
- **`pnpm build` exits 0** — build toolchain check; not a unit test
- **`pnpm lint` exits 0** — linter check; not a unit test
