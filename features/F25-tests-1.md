# F25 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/integration/f25-user-profile-detail.test.ts` — edge-case depth coverage for GET /api/users/[userId], complementing F24's existing profile detail tests

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Profile detail returns the identity cluster (userId + all linked deviceIds) | f25-user-profile-detail.test.ts | `returns deviceIds containing all 3 linked device identities in the identity cluster` |
| Profile includes first seen and last seen timestamps | f25-user-profile-detail.test.ts | `firstSeen equals the earliest event timestamp and lastSeen equals the latest` |
| Profile includes all events from all linked devices in chronological order | f25-user-profile-detail.test.ts | `returns events sorted chronologically (ASC) even when inserted out of order from different devices` |
| Anonymous events merged via identity resolution are included | f25-user-profile-detail.test.ts | `includes pre-mapping anonymous events (device_id only, user_id null) from a cluster device` |
| Event pagination works for users with many events (limit) | f25-user-profile-detail.test.ts | `returns exactly \`limit\` events and eventsTotal reflects the full unrestricted count (10 events, limit=3)` |
| Event pagination works for users with many events (offset) | f25-user-profile-detail.test.ts | `offset pagination returns a different, non-overlapping page of events` |
| Properties preserved in events (string and numeric) | f25-user-profile-detail.test.ts | `deserialises string and numeric event properties correctly in the profile response` |
| resolvedUserId computed from device mapping for anonymous events | f25-user-profile-detail.test.ts | `sets resolvedUserId from the identity mapping for events that have device_id but no user_id` |
| Empty deviceIds for user with direct events only (no mappings) | f25-user-profile-detail.test.ts | `returns empty deviceIds array when the user has no device identity mappings` |

## Notes on test scope

**All 9 tests pass against the existing implementation** (created by F24). The route handler at `src/app/api/users/[userId]/route.ts` already fully satisfies all F25 acceptance criteria. No source changes were needed.

**Coverage rationale vs F24**: F24's profile detail tests (12 tests) already covered the happy path. The F25 tests add depth:
- 3-device cluster (F24 tested 2 devices only)
- Exact ISO 8601 timestamp equality for firstSeen/lastSeen (F24 used `toContain` with date substrings)
- Out-of-order inserts across two devices verified by event name sequence
- resolvedUserId specifically verified to be non-null for an event with `userId: null` but a mapped device
- Empty `deviceIds` array for a user who never had a device mapping

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: GET /api/users/nonexistent-user-xyz → 404** — This criterion is phrased as an HTTP check against a running dev server. The unit/integration tests already verify 404 behavior by calling the handler directly, but the sprint contract specifies verifying via the live server URL.
- **HTTP check: GET /api/users/user-1?limit=5 with seed data → 200 with all expected fields** — Requires seed data to be present and the dev server running. Cannot be verified without a live server and a seeded database.
