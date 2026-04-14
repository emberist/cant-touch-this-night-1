# F4 Eval Sprint 1 — 2026-04-14

## Tests written

No new tests written. `features/F4-tests-1.md` marked all acceptance criteria as unit-testable and explicitly stated no integration/e2e gaps. The feature has no HTTP layer, so no HTTP or e2e tests are warranted. Pre-written unit tests were run as-is — no fixes were required.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| `pnpm test` → all tests pass, 0 failures | 0 failures | 57 passed, 0 failures (4 files) | ✅ |
| `pnpm lint` → exit 0 | exit 0 | exit 0 (30 files, no errors) | ✅ |
| `pnpm typecheck` → exit 0 | exit 0 | exit 0 | ✅ |
| `pnpm build` → exit 0 | exit 0 | exit 0 | ✅ |
| `src/lib/identity.ts` exists and exports `createMapping` | file + export exists | ✅ confirmed via grep | ✅ |
| `src/lib/identity.ts` exists and exports `resolveUserId` | file + export exists | ✅ confirmed via grep | ✅ |
| `src/lib/identity.ts` exists and exports `getIdentityCluster` | file + export exists | ✅ confirmed via grep | ✅ |
| `src/lib/identity.test.ts` exists and contains ≥9 test cases | ≥9 `it()` calls | 13 `it()` calls | ✅ |
| `pnpm test -- src/lib/identity.test.ts` → 0 failures | 0 failures | 0 failures | ✅ |

## Acceptance criteria coverage

| Acceptance criterion | Test covering it | Pass |
|----------------------|-----------------|------|
| A new device→user mapping can be created | "creates a new device→user mapping and persists it" | ✅ |
| Creating a mapping retroactively attributes all prior anonymous events | "retroactively attributes prior anonymous events to the mapped user" | ✅ |
| Attempting to map a device to a different user is rejected | "rejects an attempt to map a device to a different user" | ✅ |
| Mapping the same device to the same user again is a no-op | "treats re-mapping the same device to the same user as a no-op" | ✅ |
| Resolving identity for a known device returns the mapped user | "resolves the user identity for a mapped device" | ✅ |
| Resolving identity for an unknown device returns null | "returns null when resolving an unmapped device identity" | ✅ |
| Resolving identity when a user identity is explicitly provided returns that identity | "returns the explicit user identity even when the device is mapped to a different user" | ✅ |
| Multiple devices can map to the same user | "returns all device identities in the identity cluster for a user with multiple devices" | ✅ |
| The identity cluster for a user returns all linked device identities | same test as above | ✅ |

## Implementation quality notes

- `createMapping` correctly uses a `db.transaction()` wrapper for atomic insert + retroactive UPDATE, matching the plan's atomicity requirement.
- `resolveUserId` resolution order is correct: explicit userId first, then device lookup, then null.
- `getIdentityCluster` returns `[]` for unknown users (not null or undefined) — matches expected contract.
- The `CreateMappingResult` discriminated union type is exported, enabling callers to pattern-match on `status`.
- 4 bonus boundary tests were included beyond the 9 required: non-anonymous events not overwritten, both-null inputs, explicit user with no mapping, cross-device isolation during retroactive attribution.

## Score: 10/10

## Verdict: APPROVED

## Notes

No spec ambiguity encountered. All criteria pass cleanly. No integration gaps identified — this feature is pure library code with no HTTP surface.
