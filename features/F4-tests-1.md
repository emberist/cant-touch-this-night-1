# F4 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/lib/identity.test.ts` — covers all 9 sprint-contract acceptance criteria plus 3 boundary-condition tests (non-anonymous events not overwritten, both-null inputs, events from other devices not affected)

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| A new device→user mapping can be created | `src/lib/identity.test.ts` | "creates a new device→user mapping and persists it" |
| Creating a mapping retroactively attributes all prior anonymous events from that device to the user | `src/lib/identity.test.ts` | "retroactively attributes prior anonymous events to the mapped user" |
| Attempting to map a device to a different user than its existing mapping is rejected | `src/lib/identity.test.ts` | "rejects an attempt to map a device to a different user" |
| Mapping the same device to the same user again is a no-op (idempotent) | `src/lib/identity.test.ts` | "treats re-mapping the same device to the same user as a no-op" |
| Resolving identity for a known device returns the mapped user | `src/lib/identity.test.ts` | "resolves the user identity for a mapped device" |
| Resolving identity for an unknown device returns null | `src/lib/identity.test.ts` | "returns null when resolving an unmapped device identity" |
| Resolving identity when a user identity is explicitly provided returns that user identity directly | `src/lib/identity.test.ts` | "returns the explicit user identity even when the device is mapped to a different user" |
| Multiple devices can map to the same user | `src/lib/identity.test.ts` | "returns all device identities in the identity cluster for a user with multiple devices" |
| The identity cluster for a user returns all linked device identities | `src/lib/identity.test.ts` | "returns all device identities in the identity cluster for a user with multiple devices" |

## Additional boundary tests included

| Test name | Purpose |
|-----------|---------|
| "does not overwrite events that already have a user_id during retroactive attribution" | Ensures only truly anonymous events (user_id IS NULL) are retroactively updated |
| "returns an empty array for a user with no mapped devices" | getIdentityCluster with unknown user → [] |
| "returns the explicit user identity when there is no device mapping" | resolveUserId(null, 'user', db) → 'user' |
| "returns null when both deviceId and userId are null" | resolveUserId(null, null, db) → null |
| "does not attribute events from other devices during retroactive attribution" | Retroactive update is device-scoped, not global |

## Expected result shape for `createMapping`

Tests expect `createMapping` to return an object with a discriminated `status` field:
- `{ status: 'created'; retroactiveCount: number }` — new mapping inserted
- `{ status: 'noop' }` — same device→user already existed
- `{ status: 'conflict' }` — device already mapped to a different user

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- None for this task — all acceptance criteria are expressible as unit tests against the identity engine functions directly. The identity engine (`createMapping`, `resolveUserId`, `getIdentityCluster`) is pure library code with no HTTP layer; the event ingestion API (F5) that will call `createMapping` will have its own integration tests.
