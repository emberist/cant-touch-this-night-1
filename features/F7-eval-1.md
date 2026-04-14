# F7 Eval Sprint 1 — 2026-04-14

## Tests written

No new tests were written by the evaluator. The F7-tests-1.md document confirmed **no integration gaps** — all 4 spec-mandated tests use direct function calls (`createMapping`, `resolveUserId`, `getIdentityCluster`) against an isolated SQLite DB, with no HTTP routes involved. E2e coverage was not warranted: F7 introduces no new pages or user-facing routes, and the Playwright config exists but was explicitly scoped out in the plan.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| `pnpm test` passes with 0 failures | 0 failures | 80 passed, 0 failed | ✅ |
| File `tests/integration/f7-identity-resolution.test.ts` exists | File present | File present (232 lines) | ✅ |
| Test "retroactive attribution" exists and passes | Pass | `"retroactively attributes all prior anonymous events after createMapping, and resolves correctly on read"` — asserts `status:"created"`, `retroactiveCount:3`, all 3 events attributed, `resolveUserId` returns `"user-1"` after mapping | ✅ |
| Test "multiple devices same user" exists and passes | Pass | `"attributes events from multiple devices to the same user and returns all devices in the identity cluster"` — maps device-A and device-B to user-Z, asserts 4 attributed events, cluster length 2 containing both devices | ✅ |
| Test "conflicting mapping rejection" exists and passes | Pass | `"rejects a conflicting mapping and preserves the original device→user association"` — second mapping returns `{status:"conflict"}`, original `user_id:"user-Y"` preserved, `mappingCount` is 1 | ✅ |
| Test "identity resolution on read path" exists and passes | Pass | `"resolves identity correctly: mapped device → user, unmapped → null, explicit user takes precedence"` — `resolveUserId("device-M",null)→"user-N"`, `resolveUserId("device-UNKNOWN",null)→null`, `resolveUserId("device-M","user-EXPLICIT")→"user-EXPLICIT"` | ✅ |
| Each test starts with clean state (test isolation) | Unique DB per test | `beforeEach` generates a random hex-suffixed tmp path; `afterEach` calls `closeDb` + `rmSync` | ✅ |
| `pnpm lint` exits 0 | exit 0 | exit 0 (4 pre-existing warnings in `route.test.ts` for non-null assertions — not errors, not in F7 file) | ✅ |
| `pnpm typecheck` exits 0 | exit 0 | exit 0, no TypeScript errors | ✅ |
| `pnpm build` exits 0 | exit 0 | exit 0 — Next.js 16.2.3 production build completes cleanly | ✅ |

## Score: 10/10

## Verdict: APPROVED

## Notes

- F7 is test-only; no source files were modified. All identity resolution logic was already fully implemented in F4.
- The 4 pre-existing Biome warnings (`noNonNullAssertion` in `src/app/api/events/route.test.ts`) are carry-overs from F6 and do not affect this feature or its lint result.
- Total test count grew from 76 (post-F6) to 80 with the 4 new F7 tests.
