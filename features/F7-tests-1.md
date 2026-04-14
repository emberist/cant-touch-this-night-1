# F7 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/integration/f7-identity-resolution.test.ts` — covers all 4 spec-mandated integration tests: retroactive attribution, multi-device to same user, conflicting mapping rejection, and identity resolution on read path

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Test runner configured, `pnpm test` passes | (all existing + new tests pass: 80 total) | — |
| Retroactive attribution: anonymous events become attributed after `createMapping`, queries by `user_id` return all prior events | `tests/integration/f7-identity-resolution.test.ts` | `retroactively attributes all prior anonymous events after createMapping, and resolves correctly on read` |
| Retroactive attribution — `retroactiveCount` reported correctly | `tests/integration/f7-identity-resolution.test.ts` | same test as above |
| New event inserted after mapping appears in total count | `tests/integration/f7-identity-resolution.test.ts` | same test (total reaches 4) |
| `resolveUserId` returns mapped user for known device (post-mapping) | `tests/integration/f7-identity-resolution.test.ts` | same test + `resolves identity correctly` |
| Multi-device same user: events from 2+ devices attributed to one user | `tests/integration/f7-identity-resolution.test.ts` | `attributes events from multiple devices to the same user and returns all devices in the identity cluster` |
| Identity cluster contains all devices mapped to a user | `tests/integration/f7-identity-resolution.test.ts` | same test as above |
| Conflicting mapping returns `{ status: "conflict" }` | `tests/integration/f7-identity-resolution.test.ts` | `rejects a conflicting mapping and preserves the original device→user association` |
| Original mapping preserved after conflict rejection | `tests/integration/f7-identity-resolution.test.ts` | same test as above |
| Exactly 1 mapping row (no duplicate created on conflict) | `tests/integration/f7-identity-resolution.test.ts` | same test as above |
| `resolveUserId` returns null for unmapped device | `tests/integration/f7-identity-resolution.test.ts` | `resolves identity correctly: mapped device → user, unmapped → null, explicit user takes precedence` |
| Explicit `user_id` takes precedence over device mapping | `tests/integration/f7-identity-resolution.test.ts` | same test as above |
| Each test starts with clean state (test isolation via unique temp DB per test) | `tests/integration/f7-identity-resolution.test.ts` | (all tests — `beforeEach`/`afterEach` pattern) |

## Integration gaps

No integration gaps — all 4 spec-mandated tests use direct function calls (`createMapping`, `resolveUserId`, `getIdentityCluster`) with an isolated test DB. The identity resolution engine is pure library code with no HTTP routes involved in F7.
