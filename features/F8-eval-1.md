# F8 Eval Sprint 1 — 2026-04-14

## Tests written

- `tests/unit/f8-navigation.test.ts` (pre-written by test-writer) — covers NAV_ITEMS shape/content and isActiveRoute pure-function logic. No fixes needed; ran as-is.
- No new integration test files written. The integration-gap criteria (HTTP checks, file checks, typecheck, lint, build) were verified directly via Bash commands and curl during this evaluation.
- No e2e tests written. Playwright infrastructure exists (`playwright.config.ts`) but `webServer` and `baseURL` are commented out — it is not wired to test localhost. Writing Playwright tests would require configuring the framework, which is out of scope for this evaluation sprint.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| test suite 0 failures | 0 failures | 0 failures (103/103) | ✅ |
| lint exit 0 | exit 0 | exit 0 (4 pre-existing warnings, no errors) | ✅ |
| typecheck exit 0 | exit 0 | exit 0 | ✅ |
| build exit 0 | exit 0 | exit 0 (6 routes: /, /_not-found, /api/events, /events, /funnels, /insights, /users) | ✅ |
| file: src/components/sidebar.tsx exists with `'use client'` and `usePathname` | exists, contains both | exists; line 1 is `"use client"`, line 4 imports `usePathname` from `next/navigation` | ✅ |
| file: src/app/events/page.tsx contains `Event Explorer` | contains string | `<h1 data-testid="page-events">Event Explorer</h1>` | ✅ |
| file: src/app/insights/page.tsx contains `Insights` | contains string | `<h1 data-testid="page-insights">Insights</h1>` | ✅ |
| file: src/app/funnels/page.tsx contains `Funnels` | contains string | `<h1 data-testid="page-funnels">Funnels</h1>` | ✅ |
| file: src/app/users/page.tsx contains `Users` | contains string | `<h1 data-testid="page-users">Users</h1>` | ✅ |
| file: src/app/page.tsx contains `redirect` | contains `redirect` | `redirect('/events')` on line 4 | ✅ |
| file: src/app/layout.tsx contains `MiniPanel` | contains `MiniPanel` | metadata title + Sidebar renders "MiniPanel" brand | ✅ |
| HTTP: GET /events contains `Event Explorer` | contains string | grep count: 2 (h1 text + data-testid) | ✅ |
| HTTP: GET /insights contains `Insights` | contains string | grep count: 2 | ✅ |
| HTTP: GET /funnels contains `Funnels` | contains string | grep count: 2 | ✅ |
| HTTP: GET /users contains `Users` | contains string | grep count: 2 | ✅ |
| HTTP: GET / returns 307 redirect to /events | 307 + Location: /events | status 307, `location: /events` | ✅ |
| HTTP: every page contains `MiniPanel` | all 4 pages contain string | verified on /events, /insights, /funnels, /users — each grep count: 2 | ✅ |

## Score: 10/10

## Verdict: APPROVED

## Notes

- The `isActiveRoute` function correctly returns `false` for an empty pathname (`if (!pathname) return false`), satisfying the "does not throw on any input" contract.
- The Playwright e2e framework exists in the repo but `playwright.config.ts` has both `webServer` and `baseURL` commented out — it cannot test the local app without configuration changes. HTTP checks were instead performed via curl against the running dev server. This is a known infrastructure gap for future e2e work.
- The generator self-declared "every page contains MiniPanel — verified on /events only." Independent verification confirms all 4 pages contain MiniPanel (via shared layout rendering the Sidebar).
- 4 pre-existing Biome lint warnings (non-null assertions in route.test.ts from F6) carry over and are not introduced by F8. They do not block lint.
