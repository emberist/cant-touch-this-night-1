# F24 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/integration/f24-users-api.test.ts` — covers all sprint contract criteria testable without a live server (exports, search by user/device identity, anonymous users, missing params, profile detail with identity cluster, firstSeen/lastSeen, chronological event ordering, anonymous events via identity resolution, pagination, response shapes)

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `GET /api/users/route.ts` exports `GET` | f24-users-api.test.ts | "GET /api/users route exports a GET function" |
| `GET /api/users/[userId]/route.ts` exports `GET` | f24-users-api.test.ts | "GET /api/users/[userId] route exports a GET function" |
| Missing query param returns 400 with error | f24-users-api.test.ts | "returns 400 with error when query param is missing from GET /api/users" |
| Search by user identity returns matching profiles | f24-users-api.test.ts | "returns 200 with matching users array when searching by user identity substring" |
| Search result has correct eventCount and lastSeen | f24-users-api.test.ts | "returns correct eventCount and lastSeen in user summary when searching by user identity" |
| Search by device identity returns matching profiles | f24-users-api.test.ts | "returns matching user profile when searching by a device identity that is mapped to a user" |
| Search returns anonymous users (userId: null) | f24-users-api.test.ts | "returns anonymous user summary (userId: null) when searching by an unmapped device identity" |
| Each user summary has required fields | f24-users-api.test.ts | "each user summary in search results has userId, deviceId, eventCount, and lastSeen fields" |
| Results capped at 20 | f24-users-api.test.ts | "limits search results to at most 20 entries" |
| Unknown userId returns 404 with error | f24-users-api.test.ts | "returns 404 with error for an unknown userId that has no events or mappings" |
| Profile returns identity cluster | f24-users-api.test.ts | "returns the identity cluster (userId + all linked deviceIds) in the profile" |
| Profile includes firstSeen and lastSeen | f24-users-api.test.ts | "includes firstSeen and lastSeen timestamps derived from the user's events" |
| Events from all linked devices in chronological order | f24-users-api.test.ts | "returns events from all linked devices in chronological order (oldest first)" |
| Anonymous events merged via identity resolution included | f24-users-api.test.ts | "includes anonymous events (userId: null) from cluster devices in the profile" |
| Event pagination — limit respected, eventsTotal correct | f24-users-api.test.ts | "respects limit and offset for event pagination and returns correct eventsTotal" |
| Event pagination — offset returns correct page | f24-users-api.test.ts | "returns the correct page of events when offset is applied" |
| Profile response shape | f24-users-api.test.ts | "profile detail response includes userId, deviceIds, firstSeen, lastSeen, eventCount, events, eventsTotal" |
| Event shape in profile includes resolvedUserId | f24-users-api.test.ts | "each event in profile detail has id, eventName, timestamp, deviceId, userId, and resolvedUserId fields" |
| eventCount spans all linked devices | f24-users-api.test.ts | "eventCount reflects events from ALL linked devices (including events with only deviceId)" |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: `GET /api/users?query=alice` returns response body containing `"users"` key** — requires a live dev server; the route handler unit test already verifies the `users` array is present in the JSON body, but the HTTP-level check (actual TCP connection on port 3000) must be done via e2e.
- **HTTP check: `GET /api/users?query=` (empty string query) returns 400 with `"error"`** — the test suite covers missing query param (no `?query` at all), but an explicit empty-string query (`?query=`) may be handled differently depending on implementation. The Evaluator should test this via HTTP.
- **HTTP check: `GET /api/users/nonexistent-user-id` returns 404 with `"error"`** — covered by unit test ("returns 404 with error…"), but the HTTP-level check confirms routing and serialization end-to-end.
- **Type check (`pnpm typecheck`) and build (`pnpm build`)** — cannot be asserted in test code; CI must run these separately.
- **Linter (`pnpm lint`)** — enforced at CI level, not in test code.
