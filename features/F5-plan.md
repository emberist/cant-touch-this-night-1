# F5 Plan

## Acceptance criteria

_(From SPEC Task 4 — identity cluster subset)_

- [ ] Given a user identity, return all device identities linked to that user
- [ ] Multiple devices can map to the same user
- [ ] The identity cluster for a user returns all linked device identities
- [ ] An unknown user returns an empty cluster (no error)

## Dependencies

Completed features: F1 (`features/F1-done.md`), F2 (`features/F2-done.md`), F3 (`features/F3-done.md`), F4 (`features/F4-done.md`).

Exact file paths imported or extended:
- `src/lib/identity.ts` — already exports `getIdentityCluster` (implemented in F4 sprint 1)
- `src/lib/identity.test.ts` — already contains tests 8 and 9 covering `getIdentityCluster`
- `src/lib/db.ts` — `getDb()` / `closeDb()` for database access

**Note:** F4 already implemented `getIdentityCluster` at `src/lib/identity.ts:120-131` and included two tests for it (multi-device cluster, unknown-user empty array). F5 verifies completeness and adds edge-case coverage.

## Files to create or modify

- MODIFY `src/lib/identity.test.ts` — add edge-case tests specific to `getIdentityCluster`:
  1. Single device mapped to a user returns a 1-element array
  2. Cluster for user-1 does NOT include devices mapped to user-2 (isolation check)

No source code changes are expected — `getIdentityCluster` is already correctly implemented.

## Implementation order

1. **Add test: single-device cluster** in `src/lib/identity.test.ts`
   - Create mapping `device-A → user-1`. Call `getIdentityCluster('user-1')` → returns `['device-A']` (length 1).

2. **Add test: cluster isolation** in `src/lib/identity.test.ts`
   - Create mappings `device-A → user-1` and `device-B → user-2`. Call `getIdentityCluster('user-1')` → returns only `['device-A']`; `device-B` must not appear.

3. **Run full test suite and verify no regressions**
   - `pnpm test` passes with 0 failures (existing 13 tests + 2 new tests).

## Sprint contract

- [ ] `pnpm test` → all tests pass, 0 failures
- [ ] `pnpm lint` → exit 0
- [ ] `pnpm typecheck` → exit 0
- [ ] `pnpm build` → exit 0
- [ ] File `src/lib/identity.ts` exists and exports `getIdentityCluster`
- [ ] File `src/lib/identity.test.ts` contains a test verifying single-device cluster returns 1-element array
- [ ] File `src/lib/identity.test.ts` contains a test verifying cluster isolation (user-1 cluster excludes user-2 devices)
- [ ] Test check: `pnpm test -- src/lib/identity.test.ts` passes with 0 failures

## Risks and open questions

None. The core implementation is already complete and tested from F4. F5 only adds edge-case test coverage.
