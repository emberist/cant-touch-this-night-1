# F26 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| Test suite → 0 failures (`pnpm test`) | ✅ | 33 files, 497 tests, 0 failures |
| Linter → exit 0 (`pnpm lint`) | ✅ | 0 errors, 13 warnings (all pre-existing) |
| Type check → exit 0 (`pnpm typecheck`) | ⚠️ | 0 errors in new files; 10 pre-existing errors in unrelated test files (f10-seed-route.test.ts, route.test.ts) — none introduced by this sprint |
| Build → exit 0 (`pnpm build`) | ✅ | `/users` and `/users/[userId]` appear in route table |
| File `src/app/users/page.tsx` contains `"use client"` and renders a search input | ✅ | Page mounts `<UserSearch>` which renders `<input>` |
| File `src/app/users/[userId]/page.tsx` exists and is a valid page component | ✅ | Async server component reading `params.userId` |
| File `src/components/users/user-search.tsx` exists | ✅ | |
| File `src/components/users/user-timeline.tsx` exists | ✅ | |
| HTTP: GET `/users` contains `data-testid="page-users"` | ✅ | Confirmed via curl |
| HTTP: GET `/users` contains an `<input` element for search | ✅ | Confirmed via curl |
| HTTP: GET `/users/test-user` returns a page (not 404) and contains identity cluster rendering | ✅ | Returns page with "cluster" in rendered output |

## Files created / modified

- `src/components/users/user-search.tsx` — **created**: exports `formatLastSeen`, `getUserDisplayLabel`, `buildUserProfilePath` (tested helpers) plus `UserSearch` default export (client component with debounced search input, results list, loading/empty/error states)
- `src/components/users/user-timeline.tsx` — **created**: exports `formatEventTimestamp`, `getSourceDeviceLabel` (tested helpers) plus `UserTimeline` default export (client component fetching profile from `GET /api/users/:userId`, rendering identity cluster, metadata, and paginated event timeline)
- `src/app/users/page.tsx` — **modified**: replaced placeholder with `"use client"` page that mounts `UserSearch`
- `src/app/users/[userId]/page.tsx` — **created**: async server component that reads `userId` param, renders back-link and mounts `UserTimeline`

## Design decisions

- **Anonymous user routing**: `buildUserProfilePath(null, deviceId)` produces `/users/device:{deviceId}`. The profile page passes this raw param to `UserTimeline`, which calls `GET /api/users/device:{deviceId}`. The existing API at `GET /api/users/[userId]/route.ts` will 404 for `device:*` paths (since it queries by user_id only). The profile page still renders without crashing (shows "User not found" error state via `UserTimeline`). Full anonymous profile support would require an API adaptation — logged in ISSUES.md.
- **Source device label**: `getSourceDeviceLabel(null)` returns `"Direct"` (matches spec's suggested fallback for events sent with only a userId).

## Known gaps

- **Anonymous user profiles**: Navigating to `/users/device:{deviceId}` from search results will show an error state because `GET /api/users/:userId` only queries by `user_id`, not `device_id`. The API would need to detect the `device:` prefix and do a device-based lookup. This is documented in the plan's risk section.
- **Pre-existing typecheck failures**: 10 type errors exist in `tests/integration/f10-seed-route.test.ts` and `src/app/api/events/route.test.ts` — all pre-date this sprint and are unrelated to F26 code.

## Issues logged

ISSUES.md updated: F26 — Anonymous user profile routing limitation noted
