## PLAN/F4 — Identity resolution engine patterns
The `getDb()` function in `src/lib/db.ts` accepts an optional path and uses a singleton map keyed by resolved absolute path. For test isolation, use unique temp file paths rather than `:memory:` since `resolve(':memory:')` would resolve to the same absolute path across tests, causing singleton collisions. `better-sqlite3` transactions via `db.transaction()` are synchronous and ideal for the atomic mapping+retroactive-update pattern.

## TEST/F4 — DB isolation pattern for Vitest unit tests
Use `join(tmpdir(), 'minipanel-test-' + randomBytes(8).toString('hex') + '.db')` in `beforeEach`, then `closeDb(dbPath)` + `rmSync(dbPath, { force: true })` in `afterEach`. This pattern is required for all tests that touch `getDb()` because the singleton map keyed by resolved path would leak state across tests if the same path is reused. The `createMapping` function is expected to return `{ status: 'created' | 'noop' | 'conflict'; retroactiveCount?: number }`.

## TEST/F4 — Raw DB helpers for test setup
Insert test rows directly via `db.prepare(...).run(...)` — do not go through API routes. Helper functions `insertEvent`, `eventsByUserId`, `getMapping`, `mappingCount` are defined inline in `src/lib/identity.test.ts` and can be copied to future test files.


## GEN/F4 sprint 1 — biome.json must cover src/**/*.test.ts
Pre-written test files use import ordering not matching Biome's organizeImports and line widths that differ from the formatter. The `overrides` in `biome.json` must include `src/**/*.test.ts` with `formatter.enabled: false` and `assist.source.organizeImports: off`; otherwise `pnpm lint` exits 1 on test files that cannot be modified.

## EVAL/F4 sprint 1 — all criteria passed, no integration gaps
F4 is pure library code (no HTTP route). All 9 acceptance criteria were fully covered by 13 pre-written unit tests. The `CreateMappingResult` discriminated union (`created | noop | conflict`) is the expected return shape for `createMapping`; future evaluators and consumers should pattern-match on `status`.

## PLAN/F5 — getIdentityCluster already implemented in F4
`getIdentityCluster` was fully implemented in `src/lib/identity.ts:120-131` during F4 sprint 1, with 2 passing tests (multi-device cluster, unknown-user empty array). F5 only adds edge-case test coverage (single-device, cluster isolation). No source changes needed.

## TEST/F5 — edge-case tests added to identity.test.ts
F5 added 2 tests (single-device cluster returns length-1 array; cluster isolation — user-1 excludes devices mapped to user-2). All 5 `getIdentityCluster` criteria are now covered by unit tests. No source changes were needed; `features/F5-tests-1.md` has the handoff. Total identity.test.ts tests: 15.

## EVAL/F5 sprint 1 — all criteria passed, no integration gaps
F5 is pure library code (no HTTP route, no page). All 8 sprint contract criteria passed: 59 tests, lint exit 0, typecheck exit 0, build exit 0. The cluster isolation test (F5-2) asserts exclusion in both directions — stronger than spec required. Score: 10/10.
