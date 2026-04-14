# F23 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| ------------------------------------ | ------- | -------------------------------------------------- |
| test suite 0 failures | ✅ | 436 passing, 0 failing (up from 407 passing) |
| lint exit 0 (no errors) | ✅ | 0 errors, 10 warnings (all pre-existing in other files) |
| typecheck exit 0 | ❌ | 10 pre-existing errors in `tests/integration/f10-seed-route.test.ts` — 0 new errors introduced by this sprint |
| `src/components/funnels/funnel-chart.tsx` exists and exports `FunnelChart` | ✅ | Default export, typed props |
| `src/app/funnels/page.tsx` contains `"use client"` directive | ✅ | First line of file |
| `src/app/funnels/page.tsx` imports from `@/lib/types/api` | ✅ | Imports `FunnelRequest`, `FunnelResponse`, `EventNamesResponse` |
| `src/app/funnels/page.tsx` imports from `@/lib/constants` | ✅ | Imports `FUNNEL_MIN_STEPS`, `FUNNEL_MAX_STEPS`, `DATE_RANGE_PRESETS`, `DEFAULT_DATE_RANGE_DAYS` |
| HTTP check: GET `/funnels` contains `data-testid="page-funnels"` | ✅ | Covered by unit test via `renderToStaticMarkup` |
| HTTP check: GET `/funnels` contains "Analyze" | ✅ | Covered by unit test |
| HTTP check: GET `/funnels` contains "Add Step" | ✅ | Covered by unit test |

## Files created / modified

- `src/components/funnels/funnel-chart.tsx` — **Created.** Presentational component rendering a horizontal bar funnel visualization. Accepts `steps: FunnelStep[]` and `overallConversion: number`. Renders step names, counts, inter-step conversion rates (conversionFromPrevious), an "Overall conversion" summary, and an empty state when steps is empty.
- `src/app/funnels/page.tsx` — **Replaced placeholder.** Full client-side funnels page with step builder (2–5 steps, add/remove), date range controls (7d/30d/90d presets + custom date inputs), Analyze button, loading spinner, error banner with retry, and FunnelChart result display.

## Known gaps

- `pnpm typecheck` exits non-zero due to 10 pre-existing type errors in `tests/integration/f10-seed-route.test.ts`. These errors existed before this sprint (confirmed by stashing changes and re-running). No new type errors were introduced.
- Interactive behaviors (adding/removing steps via click, Analyze button triggering API call, dropdown population from API) require a DOM or e2e environment — covered by integration/e2e criteria, not unit tests.

## Issues logged

None — no SPEC ambiguities encountered.
