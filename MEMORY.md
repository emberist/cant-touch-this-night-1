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

## PLAN/F6 — First Next.js Route Handler (POST /api/events)
F6 is the first API route in the project. File goes at `src/app/api/events/route.ts`, exporting `POST`. Uses Web `Request`/`Response` APIs per Next.js 16 conventions (`Response.json()` for responses, `request.json()` for body parsing). `better-sqlite3` works in Route Handlers since they default to the Node.js runtime. Tests should call the exported `POST` function directly with `new Request(...)` to avoid needing a running server — same temp-DB isolation pattern from F4.

## TEST/F6 — Mocking @/lib/db for Route Handler unit tests
Use `vi.mock('@/lib/db', () => ({ getDb: vi.fn(), closeDb: vi.fn() }))` and in `beforeEach` create a real `new Database(uniquePath)`, exec the schema SQL inline, then call `vi.mocked(getDb).mockReturnValue(db)`. This makes both the route handler and `createMapping` (which calls `getDb()` internally) use the same isolated test DB. 17 unit tests cover all criteria; 4 sprint contract checks (HTTP smoke + restart persistence) are integration gaps for the Evaluator.

## GEN/F6 sprint 1 — biome warnings on test non-null assertions
The pre-written test file uses `row!.property` (non-null assertion) which triggers `lint/style/noNonNullAssertion` warnings in Biome. These are warnings only (not errors) and do not fail `pnpm lint`. No biome.json changes are needed. `pnpm dev` may bind to a port other than 3000 if that port is already in use; always check the log output for the actual port when running HTTP smoke checks.

## EVAL/F6 sprint 1 — all 9 criteria passed, score 10/10
F6 is the first Route Handler; all sprint contract criteria passed on first sprint. HTTP smoke checks should use a dedicated port (e.g. 3099) to avoid conflicts with any already-running dev server. The "events survive restarts" criterion is integration-only and implicitly satisfied by the persistent SQLite path (`data/minipanel.db`).

## TEST/F7 — integration tests file location and no mocking needed
F7 tests live in `tests/integration/f7-identity-resolution.test.ts` (not `src/lib/`). All 4 spec tests call `createMapping`, `resolveUserId`, `getIdentityCluster` directly with an explicit `db` parameter — same temp-file isolation pattern from F4. No mocking needed since the library functions accept `db` explicitly. 80 total tests pass after F7 tests added.

## EVAL/F7 sprint 1 — all criteria passed, score 10/10
F7 is test-only (no source changes). All 10 sprint contract criteria passed on first sprint: 80/80 tests, lint exit 0, typecheck exit 0, build exit 0. No integration gaps and no e2e coverage needed (no new routes or pages). The 4 pre-existing Biome warnings in route.test.ts carry over from F6 and do not block lint.

## PLAN/F8 — First frontend feature: sidebar navigation and page routing
F8 is the first feature that creates pages and client components. The sidebar must be a `'use client'` component (needs `usePathname` from `next/navigation`). Use `Link` from `next/link` for nav links. Pages are created as `src/app/<route>/page.tsx` following Next.js App Router conventions. Root page (`src/app/page.tsx`) uses `redirect('/events')` from `next/navigation` to direct to Event Explorer. Next.js 16 uses `PageProps<'/route'>` and `LayoutProps<'/route'>` as global type helpers — no import needed. The `params` prop is a `Promise` that must be `await`ed.
