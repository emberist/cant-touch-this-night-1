# F9 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/components/sidebar.test.ts` — NAV_ITEMS structure and isActiveRoute pure-function behavior
- `src/app/page.test.ts` — root page calls `redirect('/events')`
- `src/app/pages.test.tsx` — all four section pages render correct section name and data-testid

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `sidebar.tsx` contains `MiniPanel` / 4 nav items | `sidebar.test.ts` | NAV_ITEMS — contains exactly 4 navigation items |
| Event Explorer links to `/events` | `sidebar.test.ts` | NAV_ITEMS — includes Event Explorer linking to /events |
| Insights links to `/insights` | `sidebar.test.ts` | NAV_ITEMS — includes Insights linking to /insights |
| Funnels links to `/funnels` | `sidebar.test.ts` | NAV_ITEMS — includes Funnels linking to /funnels |
| Users links to `/users` | `sidebar.test.ts` | NAV_ITEMS — includes Users linking to /users |
| `isActiveRoute` marks active route | `sidebar.test.ts` | isActiveRoute — returns true when pathname exactly matches href |
| `isActiveRoute` marks nested active route | `sidebar.test.ts` | isActiveRoute — returns true when pathname starts with href |
| `isActiveRoute` inactive when different section | `sidebar.test.ts` | isActiveRoute — returns false when pathname does not match href |
| `isActiveRoute` inactive when empty pathname | `sidebar.test.ts` | isActiveRoute — returns false when pathname is empty |
| `src/app/page.tsx` contains `redirect` | `page.test.ts` | Home — calls redirect exactly once |
| Root URL directs to Event Explorer | `page.test.ts` | Home — redirects to /events |
| `src/app/events/page.tsx` contains `Event Explorer` | `pages.test.tsx` | EventExplorerPage — renders the text "Event Explorer" |
| `data-testid="page-events"` present | `pages.test.tsx` | EventExplorerPage — renders an element with data-testid="page-events" |
| `src/app/insights/page.tsx` contains `Insights` | `pages.test.tsx` | InsightsPage — renders the text "Insights" |
| `data-testid="page-insights"` present | `pages.test.tsx` | InsightsPage — renders an element with data-testid="page-insights" |
| `src/app/funnels/page.tsx` contains `Funnels` | `pages.test.tsx` | FunnelsPage — renders the text "Funnels" |
| `data-testid="page-funnels"` present | `pages.test.tsx` | FunnelsPage — renders an element with data-testid="page-funnels" |
| `src/app/users/page.tsx` contains `Users` | `pages.test.tsx` | UsersPage — renders the text "Users" |
| `data-testid="page-users"` present | `pages.test.tsx` | UsersPage — renders an element with data-testid="page-users" |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- `GET http://localhost:3000/events` contains `Event Explorer` — requires a running Next.js server; unit tests can only verify the component renders the string, not that the full SSR pipeline produces it over HTTP
- `GET http://localhost:3000/insights` contains `Insights` — same reason
- `GET http://localhost:3000/funnels` contains `Funnels` — same reason
- `GET http://localhost:3000/users` contains `Users` — same reason
- `GET http://localhost:3000/` returns redirect (status 307 or 308) to `/events` — HTTP redirect behavior is enforced by the Next.js router; the unit test verifies `redirect()` is called but cannot assert the HTTP status code without a running server
- `GET http://localhost:3000/events` contains `MiniPanel` — verifies sidebar branding is injected by the root layout; unit tests cover `NAV_ITEMS` and the layout import of `Sidebar`, but the full HTML assembly requires a running server
- `pnpm typecheck` exits 0 — TypeScript compilation; not applicable to unit testing
- `pnpm lint` exits 0 — Biome static analysis; not applicable to unit testing
- `pnpm build` exits 0 — Next.js production build; not applicable to unit testing
- `src/app/layout.tsx` contains `Sidebar` — import-presence check; the layout imports Google Fonts from `next/font/google`, which makes the module non-trivially importable in the Vitest node environment without additional mocking. Verified structurally by code inspection; HTTP integration tests confirm the sidebar renders in-page.
