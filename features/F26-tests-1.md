# F26 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/components/users/user-search.test.ts` — covers `formatLastSeen`, `getUserDisplayLabel`, `buildUserProfilePath` helpers
- `src/components/users/user-timeline.test.ts` — covers `formatEventTimestamp`, `getSourceDeviceLabel` helpers

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Search results show identity (display label) | user-search.test.ts | `getUserDisplayLabel > returns the userId when userId is provided` |
| Search results show identity (anonymous device) | user-search.test.ts | `getUserDisplayLabel > returns the deviceId when userId is null` |
| Search results show identity (userId wins over deviceId) | user-search.test.ts | `getUserDisplayLabel > prefers userId over deviceId when both are present` |
| Search results show last seen | user-search.test.ts | `formatLastSeen > returns a non-empty string for a valid ISO timestamp` |
| Search results show last seen (year visible) | user-search.test.ts | `formatLastSeen > includes the year in the output` |
| Search results show last seen (distinct months) | user-search.test.ts | `formatLastSeen > returns different strings for timestamps in different months` |
| Clicking user opens profile (path contains userId) | user-search.test.ts | `buildUserProfilePath > includes the userId in the path when userId is provided` |
| Clicking user opens profile (anonymous uses device path) | user-search.test.ts | `buildUserProfilePath > includes the deviceId in the path when userId is null` |
| Clicking user opens profile (userId vs device paths differ) | user-search.test.ts | `buildUserProfilePath > returns different paths for a userId vs deviceId with the same value` |
| Each event shows timestamp (non-empty) | user-timeline.test.ts | `formatEventTimestamp > returns a non-empty string for a valid ISO timestamp` |
| Each event shows timestamp (year visible) | user-timeline.test.ts | `formatEventTimestamp > includes the year in the output` |
| Each event shows timestamp (time precision — same day) | user-timeline.test.ts | `formatEventTimestamp > returns different strings for timestamps that differ by one hour` |
| Each event shows source device (real device) | user-timeline.test.ts | `getSourceDeviceLabel > returns the deviceId string when deviceId is provided` |
| Each event shows source device (null fallback) | user-timeline.test.ts | `getSourceDeviceLabel > returns a non-empty fallback string when deviceId is null` |
| Source device null fallback is not "null"/"undefined" | user-timeline.test.ts | `getSourceDeviceLabel > does not return 'null' or 'undefined' as a string when deviceId is null` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **Search input finds users by email/user identity** — requires a running server and database with seeded users; cannot be unit-tested without HTTP
- **Search input finds users by device identity** — same reason
- **Clicking a user opens their profile detail** — requires browser navigation (React Router + DOM)
- **Profile shows identity cluster (user identity + all device identities)** — requires HTTP call to `GET /api/users/:userId`; identity cluster data is assembled server-side
- **Profile shows first seen and last seen timestamps** — requires HTTP; timestamps come from the API response
- **Event timeline shows all events in chronological order** — requires HTTP call to `GET /api/users/:userId` with event data
- **Timeline includes events from all linked devices** — requires seeded DB with identity mappings and HTTP
- **"Load more" works for users with many events** — requires DOM interaction + HTTP pagination
- **File `src/app/users/page.tsx` contains `"use client"` and renders a search input** — static analysis / HTTP check (`data-testid="page-users"` + `<input`)
- **File `src/app/users/[userId]/page.tsx` exists and is a valid page component** — existence + HTTP check (not 404)
- **HTTP check: GET `/users` contains `data-testid="page-users"`** — HTTP/e2e
- **HTTP check: GET `/users` contains an `<input` element for search** — HTTP/e2e
- **HTTP check: GET `/users/test-user` returns a page (not 404) and contains identity cluster rendering** — HTTP/e2e
