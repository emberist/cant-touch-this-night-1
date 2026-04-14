# F5 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/lib/identity.test.ts` — added 2 new edge-case tests for `getIdentityCluster` (single-device cluster, cluster isolation)

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Single device mapped to a user returns a 1-element array | `src/lib/identity.test.ts` | `returns a 1-element array when exactly one device is mapped to the user` |
| Cluster for user-1 does NOT include devices mapped to user-2 (isolation) | `src/lib/identity.test.ts` | `excludes devices mapped to other users from the identity cluster` |
| Given a user identity, return all device identities linked to that user | `src/lib/identity.test.ts` | `returns all device identities in the identity cluster for a user with multiple devices` (existing test 8, retained) |
| An unknown user returns an empty cluster | `src/lib/identity.test.ts` | `returns an empty array for a user with no mapped devices` (existing test 9, retained) |
| Multiple devices can map to the same user | `src/lib/identity.test.ts` | `returns all device identities in the identity cluster for a user with multiple devices` (existing test 8, retained) |

## Integration gaps

None. `getIdentityCluster` is pure library code — no HTTP routes involved. All sprint contract criteria are fully exercised by unit tests.
