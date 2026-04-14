# F25 Plan

## Acceptance criteria

- [ ] Profile detail returns the identity cluster (user identity + all linked device identities)
- [ ] Profile includes first seen and last seen timestamps
- [ ] Profile includes all events from all linked devices in chronological order
- [ ] Anonymous events merged via identity resolution are included
- [ ] Event pagination works for users with many events

## Dependencies

Completed features this builds on (all have `F*-done` sentinel files):

- **F1** (data contracts): `src/lib/types/api.ts` — `UserProfileDetail`, `ResolvedEvent`, `ApiErrorResponse`, `UserProfileParams`
- **F1** (domain types): `src/lib/types/domain.ts` — `UserProfile`, `Event`, `PropertyValue`
- **F2** (constants): `src/lib/constants.ts` — `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`
- **F3** (database): `src/lib/db.ts` — `getDb()`, events + identity_mappings tables
- **F4/F5** (identity engine): `src/lib/identity.ts` — `resolveUserId()`, `getIdentityCluster()`
- **F6** (event ingestion): `src/app/api/events/route.ts` — events exist in the database
- **F24** (user search): `src/app/api/users/route.ts` — search endpoint; F24 also created `src/app/api/users/[userId]/route.ts` (the profile detail endpoint that this feature owns)

**Critical note:** The route file `src/app/api/users/[userId]/route.ts` already exists — it was created by F24 as part of implementing the full user profiles API. The existing implementation already handles identity cluster retrieval, first/last seen computation, chronological event ordering (ASC), anonymous event inclusion via device cluster lookup, and limit/offset pagination. The existing F24 test file (`tests/integration/f24-users-api.test.ts`) already contains 12 profile detail tests covering all acceptance criteria.

Exact files that will be imported or extended:

- `src/app/api/users/[userId]/route.ts` — the profile detail route handler (already exists, verify correctness)
- `src/lib/identity.ts` — `getIdentityCluster`, `resolveUserId` (already used by the route)
- `src/lib/db.ts` — `getDb` (already used by the route)
- `src/lib/constants.ts` — `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE` (already used by the route)
- `src/lib/types/api.ts` — `UserProfileDetail`, `ResolvedEvent`, `ApiErrorResponse` (already used by the route)

## Files to create or modify

- CREATE `tests/integration/f25-user-profile-detail.test.ts` — dedicated F25 test file for the profile detail endpoint, with tests that specifically validate F25 acceptance criteria and edge cases not covered by F24 tests

No source file changes expected. The endpoint is already fully implemented.

## Implementation order

### Step 1: Verify the existing route handler

Read `src/app/api/users/[userId]/route.ts` and confirm it satisfies all F25 acceptance criteria:
- Returns `userId`, `deviceIds` (identity cluster), `firstSeen`, `lastSeen`, `eventCount`, `events`, `eventsTotal`
- Queries events via `WHERE (user_id = ? OR device_id IN (...))` to include anonymous events from cluster devices
- Orders events by `timestamp ASC` (chronological)
- Applies `LIMIT ? OFFSET ?` for pagination
- Uses `getIdentityCluster()` and `resolveUserId()` from the identity engine
- Returns 404 when user has no events and no identity cluster

### Step 2: Create `tests/integration/f25-user-profile-detail.test.ts`

Write a dedicated test file focused on F25 acceptance criteria. Use the established pattern: `vi.mock('@/lib/db')`, temp DB file per test, direct SQL inserts for setup, call the exported `GET` handler directly with `new Request(...)` and `{ params: Promise.resolve({ userId }) }`.

Tests to include:

1. **Identity cluster returned** — Create mappings for 3 devices to one user, request profile, assert `deviceIds` contains all 3.
2. **First seen and last seen timestamps** — Insert events at known timestamps, assert `firstSeen` is the earliest and `lastSeen` is the latest.
3. **Chronological event ordering** — Insert events out of order across multiple devices, assert response events are sorted oldest-first by timestamp.
4. **Anonymous events included via identity resolution** — Insert events with `device_id` only (no `user_id`) for a device that is mapped to a user, request the user's profile, assert those anonymous events appear in the timeline.
5. **Event pagination with limit and offset** — Insert 10 events, request with `limit=3&offset=0`, assert 3 events returned and `eventsTotal=10`. Then request with `offset=3`, assert different events.
6. **Properties preserved in events** — Insert an event with string and numeric properties, request profile, assert properties are correctly deserialized in the event response.
7. **Resolved user identity on each event** — Insert events from a mapped device (some with `user_id` set, some without), assert all events have `resolvedUserId` set to the mapped user.
8. **Empty identity cluster for user with direct events only** — Insert events with `user_id` set directly (no device mappings), assert `deviceIds` is an empty array and events still appear.
9. **404 for nonexistent user** — Request profile for a userId with no events or mappings, assert 404 with error message.

## Sprint contract

- [ ] Test suite passes: `pnpm test` exits 0 with 0 failures
- [ ] Linter passes: `pnpm lint` exits 0
- [ ] Type check passes: `pnpm typecheck` exits 0
- [ ] Build passes: `pnpm build` exits 0
- [ ] File `src/app/api/users/[userId]/route.ts` exists and exports `GET`
- [ ] File `tests/integration/f25-user-profile-detail.test.ts` exists and contains at least 9 test cases
- [ ] HTTP check: start dev server, GET `http://localhost:3000/api/users/nonexistent-user-xyz` → response status 404, body contains `"error"`
- [ ] HTTP check: start dev server (with seed data), GET `http://localhost:3000/api/users/user-1?limit=5` → response contains `"userId"`, `"deviceIds"`, `"firstSeen"`, `"lastSeen"`, `"eventCount"`, `"events"`, `"eventsTotal"`, and `events` array has length ≤ 5

## Risks and open questions

- **Implementation already exists from F24:** The route handler was created during F24's sprint as part of implementing the full user profiles API (both search + detail). The F25 developer should verify the existing code rather than rewriting. If any gaps are found (unlikely given F24's 9/10 eval), make targeted fixes.
- **Duplicate test coverage:** F24's test file already has 12 tests for the profile detail endpoint. The F25 test file should focus on edge cases and property/resolvedUserId verification to add value beyond F24's coverage, not duplicate identical tests.
- **Seed data user IDs:** The HTTP check with seed data references `user-1`, which is the pattern used by the sample data generator (F10). If seed data uses a different naming convention, the HTTP check URL should be adjusted to match an actual seeded user ID.
