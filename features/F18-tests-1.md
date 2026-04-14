# F18 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/insights/page.test.tsx` — extended with F18 sections covering: source-file content contracts, all 6 measure labels in initial HTML, regression check for existing measures, property dropdown absent in initial state

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| File contains `"sum"` measure value | `src/app/insights/page.test.tsx` | `source file contains "sum" measure value` |
| File contains `"average"` measure value | `src/app/insights/page.test.tsx` | `source file contains "average" measure value` |
| File contains `"min"` measure value | `src/app/insights/page.test.tsx` | `source file contains "min" measure value` |
| File contains `"max"` measure value | `src/app/insights/page.test.tsx` | `source file contains "max" measure value` |
| File fetches `/api/events/properties` | `src/app/insights/page.test.tsx` | `source file fetches /api/events/properties for property metadata` |
| File declares `selectedProperty` state variable | `src/app/insights/page.test.tsx` | `source file declares a selectedProperty state variable` |
| Initial render has "Sum" measure label | `src/app/insights/page.test.tsx` | `renders a "Sum" measure option` |
| Initial render has "Average" measure label | `src/app/insights/page.test.tsx` | `renders an "Average" measure option` |
| Initial render has "Min" measure label | `src/app/insights/page.test.tsx` | `renders a "Min" measure option` |
| Initial render has "Max" measure label | `src/app/insights/page.test.tsx` | `renders a "Max" measure option` |
| "Total Events" still present (regression) | `src/app/insights/page.test.tsx` | `still renders "Total Events" measure option (regression)` |
| "Unique Users" still present (regression) | `src/app/insights/page.test.tsx` | `still renders "Unique Users" measure option (regression)` |
| Property dropdown absent in initial state | `src/app/insights/page.test.tsx` | `does NOT render a property selector before a numeric measure is selected` |
| Property label absent in initial state | `src/app/insights/page.test.tsx` | `does NOT render a property label in the initial state` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- `GET /api/events/properties?eventName=Page%20Viewed → 200 with "properties"` — already covered by `tests/integration/f16-numeric-aggregation.test.ts`; no new integration test needed
- `GET /api/trends?eventName=Page%20Viewed&measure=sum&property=amount → 200 with "series"` — already covered by `tests/integration/f16-numeric-aggregation.test.ts`; no new integration test needed
- **Property dropdown only shows numeric properties** — requires simulating state change (selecting a numeric measure); `renderToStaticMarkup` captures initial state only; needs a DOM-rendering test (jsdom/testing-library) or Playwright e2e
- **Selecting a numeric measure + property updates the chart** — requires user interaction simulation; needs jsdom + testing-library or Playwright
- **Switching back to Total Events / Unique Users hides the property dropdown** — same reason; interaction-dependent; needs jsdom or Playwright
- **String properties do not appear in property dropdown** — requires inspecting rendered dropdown contents after state change; needs jsdom or Playwright
