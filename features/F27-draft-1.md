# F27 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| test suite 0 failures | ✅ | 561 passing, 0 failing (39 test files) |
| lint exit 0 | ✅ | 0 errors, 13 pre-existing warnings |
| build exit 0 | ✅ | All 15 routes compiled successfully |
| typecheck exit 0 | ⚠️ | 10 pre-existing errors in test files (route.test.ts, f10-seed-route.test.ts) — confirmed pre-existing via `git stash` |
| `src/components/ui/loading-spinner.tsx` exists | ✅ | Created |
| `src/components/ui/empty-state.tsx` exists | ✅ | Created |
| `src/components/ui/error-banner.tsx` exists | ✅ | Created |
| `src/app/error.tsx` exists | ✅ | Created with "use client" directive |
| HTTP `page-events` testid | ✅ | `data-testid="page-events"` present in events page (unchanged) |
| HTTP `page-insights` testid | ✅ | `data-testid="page-insights"` present in insights page (unchanged) |
| HTTP `page-funnels` testid | ✅ | `data-testid="page-funnels"` present in funnels page (unchanged) |
| HTTP `page-users` testid | ✅ | `data-testid="page-users"` present in users page (unchanged) |

## Files created / modified

- `src/components/ui/loading-spinner.tsx` — NEW: shared spinner with `animate-spin` class and optional `label` prop (default "Loading...")
- `src/components/ui/empty-state.tsx` — NEW: shared empty state with required `title`, optional `description` and `action` props
- `src/components/ui/error-banner.tsx` — NEW: shared error banner with `message` and optional `onRetry` callback; shows Retry button only when callback provided
- `src/app/error.tsx` — NEW: Next.js root error boundary with "use client" directive; shows friendly message, hides raw error details
- `src/app/events/page.tsx` — replaced inline `LoadingSpinner`/`EmptyState` sub-components with shared imports; replaced duplicated retry fetch logic with `useCallback`-based `fetchEvents`; added `res.ok` check to both fetch calls; switched ErrorBanner to shared component
- `src/app/insights/page.tsx` — replaced inline empty state divs with `EmptyState`; replaced inline error banner with `ErrorBanner`; added `res.ok` checks to all three fetch calls (event names, property metadata, trends)
- `src/app/funnels/page.tsx` — replaced inline spinner/empty-state/error-banner with shared components; added `res.ok` check to funnel fetch
- `src/components/users/user-search.tsx` — removed all 4 inline sub-components (`LoadingSpinner`, `EmptyState`, `InitialState`, `ErrorState`); replaced with shared imports; added `res.ok` check to search fetch
- `src/components/users/user-timeline.tsx` — removed inline `LoadingSpinner` and `ErrorState` sub-components; replaced with shared imports; `res.ok` check was already present
- `src/components/insights/trends-chart.tsx` — replaced inline spinner div in loading state with shared `LoadingSpinner`
- `src/components/funnels/funnel-chart.tsx` — replaced inline empty div with shared `EmptyState`

## Known gaps

- `pnpm typecheck` exits non-zero due to 10 pre-existing type errors in `src/app/api/events/route.test.ts` and `tests/integration/f10-seed-route.test.ts`. These errors existed before this sprint (confirmed via `git stash`). None of my files introduced new type errors.
- HTTP checks (`GET /events` etc.) require a running server and are not unit-testable; left to the Evaluator per F27-tests-1.md.

## Issues logged

None
