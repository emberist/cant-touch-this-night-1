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
