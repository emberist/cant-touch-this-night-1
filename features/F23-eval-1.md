# F23 Eval Sprint 1 — 2026-04-14

## Tests written

- `tests/f23-funnels.spec.ts` — 14 Playwright e2e tests covering all integration gaps from F23-tests-1.md:
  - HTTP checks (page-funnels testid, Analyze button, Add Step button)
  - Step builder: initial 2-step count, Add Step up to 5, Remove down to 2, disabled state at max
  - Event dropdowns populated from database
  - Analyze flow: funnel results rendered with Overall conversion label and % values
  - Date range: preset buttons visible and active-state updates, custom date inputs present
  - Analyze button disabled when < 2 steps filled

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| Test suite → 0 failures (`pnpm test`) | 0 failures | 436 passed, 0 failed | ✅ |
| Lint → exit 0 (`pnpm lint`) | exit 0 | exit 0, 0 errors, 10 pre-existing warnings | ✅ |
| Typecheck → exit 0 (`pnpm typecheck`) | exit 0 | exit 2 — 10 pre-existing errors in `tests/integration/f10-seed-route.test.ts`, 0 new errors | ❌ (pre-existing) |
| Build → exit 0 (`pnpm build`) | exit 0 | exit 0, 14 routes compiled successfully | ✅ |
| `src/components/funnels/funnel-chart.tsx` exists and exports `FunnelChart` | file exists, default export | Confirmed — default export `FunnelChart` | ✅ |
| `src/app/funnels/page.tsx` contains `"use client"` directive | first line | Line 1: `"use client";` | ✅ |
| `src/app/funnels/page.tsx` imports from `@/lib/types/api` | import present | Imports `FunnelRequest`, `FunnelResponse`, `EventNamesResponse` | ✅ |
| `src/app/funnels/page.tsx` imports from `@/lib/constants` | import present | Imports `FUNNEL_MIN_STEPS`, `FUNNEL_MAX_STEPS`, `DATE_RANGE_PRESETS`, `DEFAULT_DATE_RANGE_DAYS` | ✅ |
| HTTP: GET `/funnels` contains `data-testid="page-funnels"` | present | Found via curl and Playwright | ✅ |
| HTTP: GET `/funnels` contains text "Analyze" | present | Found via curl and Playwright | ✅ |
| HTTP: GET `/funnels` contains text "Add Step" | present | Found via curl and Playwright | ✅ |
| Users can select 2–5 events as funnel steps | step count 2–5 | Verified: initial 2 steps, Add Step up to 5 (disabled at max), Remove down to 2 (hidden at min) | ✅ |
| "Add Step" adds a new step (up to 5) | disabled at FUNNEL_MAX_STEPS | Playwright: button disabled after 3 adds | ✅ |
| "Remove" removes a step (down to 2) | hidden at FUNNEL_MIN_STEPS | Playwright: Remove hidden when steps=2, visible when steps=3 | ✅ |
| Event dropdowns populated from the database | options from API | Playwright: options contain seeded event names (Page Viewed, etc.) | ✅ |
| Clicking "Analyze" displays funnel results | FunnelChart rendered | Playwright: "Overall conversion" visible after Analyze | ✅ |
| Funnel visualization shows drop-off at each step | bars with decreasing width | Code: `barWidth = (step.count / step1Count) * 100` — step 1 always 100%, subsequent steps narrower | ✅ |
| Conversion rates displayed between steps | `conversionFromPrevious` shown | Code: rendered between each step pair with "converted from previous step" label | ✅ |
| Overall conversion rate displayed | "Overall conversion" label | Playwright: visible after Analyze | ✅ |
| Date range selector works | presets + custom inputs | Playwright: 7d/30d/90d buttons present and active state updates; date inputs editable | ✅ |
| Loading indicator shows during computation | spinner visible | Code: `animate-spin` spinner rendered when `loading === true` | ✅ (code verified; async state too transient for e2e) |

## Score: 9/10

## Verdict: APPROVED

## Notes

- **Typecheck failure is pre-existing**: all 10 type errors are confined to `tests/integration/f10-seed-route.test.ts` and existed before this sprint (confirmed in F23-draft-1.md and reproduced without touching F23 files). Zero new type errors were introduced. The build (`pnpm build`) passes cleanly.
- **Loading indicator**: the spinner is correctly implemented in code (`loading && <div className="animate-spin ..."/>`) but the async state transition is too brief to reliably assert in e2e without request interception. Code review confirms compliance.
- **Funnel bar width**: the visualization encodes drop-off via CSS `width` percentages computed from `step.count / step1Count`. This is correct and visually communicates conversion at each step.
- **No spec ambiguities encountered.**
