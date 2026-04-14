# F24 Plan

## Acceptance criteria

- [ ] Search by user identity (e.g., email) returns matching profiles
- [ ] Search by device identity returns matching profiles
- [ ] Profile detail returns the identity cluster (user identity + all linked device identities)
- [ ] Profile includes first seen and last seen timestamps
- [ ] Profile includes all events from all linked devices in chronological order
- [ ] Anonymous events merged via identity resolution are included
- [ ] Event pagination works for users with many events

## Dependencies

Completed features this builds on (no `F*-done` sentinel files exist yet, but features F1–F23 have been generated per `features/status.md`):

- **F1** (data contracts): `src/lib/types/api.ts` — `UserSearchParams`, `UserSummary`, `UserSearchResponse`, `UserProfileDetail`, `UserProfileParams`, `ResolvedEvent`
- **F1** (domain types): `src/lib/types/domain.ts` — `UserProfile`, `Event`, `PropertyValue`
- **F2** (constants): `src/lib/constants.ts` — `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`
- **F3** (database): `src/lib/db.ts` — `getDb()`, events + identity_mappings tables with indexes on `user_id`, `device_id`, `timestamp`
- **F4/F5** (identity engine): `src/lib/identity.ts` — `resolveUserId()`, `getIdentityCluster()`

Exact files that will be imported or extended:

- `src/lib/db.ts` (import `getDb`)
- `src/lib/identity.ts` (import `resolveUserId`, `getIdentityCluster`)
- `src/lib/constants.ts` (import `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`)
- `src/lib/types/api.ts` (import `UserSearchResponse`, `UserSummary`, `UserProfileDetail`, `ResolvedEvent`, `ApiErrorResponse`)
- `src/lib/types/domain.ts` (import `PropertyValue`)

## Files to create or modify

- CREATE `src/app/api/users/route.ts` — GET handler for user search (`?query=...`)
- CREATE `src/app/api/users/[userId]/route.ts` — GET handler for user profile detail (`?limit=&offset=`)
- CREATE `tests/integration/f24-users-api.test.ts` — integration tests for both endpoints

## Implementation order

### Step 1: Create `src/app/api/users/route.ts` — User search endpoint

Implement `GET /api/users?query=<string>`:

1. Extract `query` from URL search params. If missing or empty, return 400 error.
2. Search for matches across both user identities and device identities:
   - **Identified users**: query `identity_mappings` for rows where `user_id LIKE '%query%'`, then for each matched user_id, aggregate event data (count, last seen) across ALL their linked devices.
   - **Device identity matches**: query `identity_mappings` for `device_id LIKE '%query%'`, resolve to user_id, and return the user profile summary.
   - **Direct user_id matches in events**: query `events` where `user_id LIKE '%query%'` for users who may not have any device mappings.
   - **Anonymous device matches**: query `events` where `device_id LIKE '%query%' AND user_id IS NULL` and no mapping exists — return as anonymous profile summaries.
3. Deduplicate results (a user may match via both their user_id and a device_id).
4. Limit results to 20.
5. Return `UserSearchResponse` with `UserSummary[]` — each containing `userId`, `deviceId`, `eventCount`, `lastSeen`.

### Step 2: Create `src/app/api/users/[userId]/route.ts` — User profile detail endpoint

Implement `GET /api/users/:userId?limit=&offset=`:

1. Extract `userId` from the route params (Next.js 16 dynamic route — `params` is a Promise that must be awaited).
2. Extract optional `limit` and `offset` from URL search params. Apply `DEFAULT_PAGE_SIZE` / `MAX_PAGE_SIZE` clamping.
3. Get the identity cluster via `getIdentityCluster(userId)`.
4. Query ALL events attributed to this user — events where `user_id = userId` OR `device_id IN (cluster devices)` — ordered chronologically (oldest first, ASC).
5. Compute `firstSeen` (MIN timestamp), `lastSeen` (MAX timestamp), and `eventCount` (total).
6. Apply pagination (LIMIT/OFFSET) to the event list.
7. For each event, apply `resolveUserId()` to produce `ResolvedEvent`.
8. Return `UserProfileDetail` shape: `{ userId, deviceIds, firstSeen, lastSeen, eventCount, events, eventsTotal }`.
9. If no events exist for the userId (and no identity cluster), return 404.

### Step 3: Create `tests/integration/f24-users-api.test.ts`

Write integration tests using the established pattern (temp DB file, `getDb(dbPath)`, direct DB inserts for setup, call exported route handlers with `new Request(...)`):

1. **Search by user identity** — insert events with `user_id = 'alice@test.com'`, search `?query=alice`, assert result contains the user with correct event count and last seen.
2. **Search by device identity** — insert events with `device_id = 'device-ABC'`, create mapping `device-ABC → bob@test.com`, search `?query=device-ABC`, assert result contains `bob@test.com`.
3. **Search returns anonymous users** — insert events with only `device_id = 'anon-device'` (no mapping), search `?query=anon-device`, assert result contains anonymous summary with `userId: null`.
4. **Profile detail returns identity cluster** — create mappings `device-1 → user-X` and `device-2 → user-X`, request `/api/users/user-X`, assert `deviceIds` contains both devices.
5. **Profile includes all events from all linked devices in chronological order** — insert events across multiple devices at different timestamps, all mapped to same user, request profile, assert events are oldest-first and include events from all devices.
6. **Anonymous events merged via identity resolution are included** — insert anonymous events for a device, then create mapping, request profile, assert the previously-anonymous events appear.
7. **Event pagination works** — insert many events, request with `limit=2&offset=0`, assert 2 events returned with correct `eventsTotal`.
8. **Missing query param returns 400** — `GET /api/users` with no `?query` returns 400.
9. **Unknown userId returns 404** — `GET /api/users/nonexistent` returns 404.

## Sprint contract

- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] Linter → exit 0 (`pnpm lint`)
- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] File `src/app/api/users/route.ts` exists and exports `GET`
- [ ] File `src/app/api/users/[userId]/route.ts` exists and exports `GET`
- [ ] File `tests/integration/f24-users-api.test.ts` exists and contains at least 7 test cases
- [ ] HTTP check: start dev server, GET `http://localhost:3000/api/users?query=alice` → response contains `"users"`
- [ ] HTTP check: start dev server, GET `http://localhost:3000/api/users?query=` → response status 400, contains `"error"`
- [ ] HTTP check: start dev server, GET `http://localhost:3000/api/users/nonexistent-user-id` → response status 404, contains `"error"`

## Risks and open questions

1. **Search strategy**: The spec says "searches for matches across user identities and device identities." The search must look in both `identity_mappings` (for mapped users/devices) and `events` (for users who sent events with explicit `user_id` but no device mapping, and for permanently anonymous devices). A LIKE-based search across both tables with deduplication is the simplest correct approach. An FTS index would be overkill for the expected data volume.

2. **Anonymous user profile detail**: The spec focuses on identified users (`UserProfile.userId` is `string`, not nullable). If someone requests `/api/users/<device-id>` for an anonymous user, the route won't match the identity model. The search endpoint should surface anonymous users, but profile detail will only work for resolved user identities. This aligns with the `UserProfileDetail extends UserProfile` contract where `userId` is required.

3. **Next.js 16 dynamic route params**: `params` is a `Promise` in Next.js 16 and must be `await`ed. The route file at `src/app/api/users/[userId]/route.ts` must use `async function GET(request, { params })` and `const { userId } = await params`.

4. **Result limit for search**: The spec says "Limit results to a reasonable number (e.g., 20)." Using a hardcoded 20 is fine — no need to add a new constant since this is specific to user search and not reused elsewhere.
