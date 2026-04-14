# F7 Plan

## Acceptance criteria

- [ ] A test runner is configured and tests can be executed with a single command
- [ ] All 4 tests pass
- [ ] Tests verify retroactive attribution (anonymous → identified)
- [ ] Tests verify multi-device to same user
- [ ] Tests verify conflicting mapping rejection
- [ ] Tests verify identity resolution on read path
- [ ] Each test starts with a clean state (test isolation)

## Dependencies

Completed features this builds on:
- **F1** (`features/F1-done.md`) — TypeScript data contracts
- **F2** (`features/F2-done.md`) — Shared constants
- **F3** (`features/F3-done.md`) — SQLite storage schema
- **F4** (`features/F4-done.md`) — Identity resolution engine
- **F5** (`features/F5-done.md`) — Identity cluster lookup
- **F6** (`features/F6-done.md`) — Event ingestion API

Exact file paths that will be imported or extended:
- `src/lib/identity.ts` — `createMapping`, `resolveUserId`, `getIdentityCluster`
- `src/lib/db.ts` — `getDb`, `closeDb`
- `src/app/api/events/route.ts` — `POST` handler (for API-level integration tests)

## Toolchain

| Purpose       | Command          |
|---------------|------------------|
| Test          | `pnpm test`      |
| Build         | `pnpm build`     |
| Typecheck     | `pnpm typecheck` |
| Lint          | `pnpm lint`      |
| Dev server    | `pnpm dev`       |
| E2e           | Playwright exists (`playwright.config.ts`) but is not configured for this feature |

## Files to create or modify

- **CREATE** `tests/integration/f7-identity-resolution.test.ts` — The 4 spec-mandated integration tests verifying the full identity resolution flow

No source files need modification — this feature is test-only.

## Implementation order

### Step 1: Create the integration test file

Create `tests/integration/f7-identity-resolution.test.ts` with the following 4 test cases, using the established DB isolation pattern (unique temp SQLite path per test, `getDb(dbPath)` in `beforeEach`, `closeDb(dbPath)` + `rmSync` in `afterEach`).

**Test 1 — Retroactive attribution (full flow):**
- Start with a clean DB (guaranteed by `beforeEach`)
- Insert 3+ events with `device-A` and no `user_id` (anonymous) using direct DB inserts (`db.prepare(...).run(...)`)
- Call `createMapping("device-A", "user-1", db)` to trigger identity resolution
- Verify the result is `{ status: "created", retroactiveCount: 3 }`
- Query events `WHERE user_id = 'user-1'` — assert all 3 events are now attributed
- Insert a NEW event with `device-A` and `user_id: "user-1"` — verify total events for `user-1` is now 4
- Call `resolveUserId("device-A", null, db)` — verify it returns `"user-1"`

**Test 2 — Multiple devices, same user:**
- Insert events for `device-A` (anonymous) and events for `device-B` (anonymous)
- Call `createMapping("device-A", "user-Z", db)` and `createMapping("device-B", "user-Z", db)`
- Query events `WHERE user_id = 'user-Z'` — assert events from BOTH devices are attributed
- Call `getIdentityCluster("user-Z", db)` — assert it contains both `device-A` and `device-B`

**Test 3 — Conflicting mapping rejection:**
- Call `createMapping("device-X", "user-Y", db)` — assert `{ status: "created" }`
- Call `createMapping("device-X", "user-OTHER", db)` — assert `{ status: "conflict" }`
- Query `identity_mappings WHERE device_id = 'device-X'` — assert `user_id` is still `"user-Y"`
- Assert exactly 1 row exists for `device-X` (no duplicate created)

**Test 4 — Identity resolution on read path:**
- Call `createMapping("device-M", "user-N", db)`
- Call `resolveUserId("device-M", null, db)` — assert returns `"user-N"` (mapped device resolves)
- Call `resolveUserId("device-UNKNOWN", null, db)` — assert returns `null` (unmapped device)
- Call `resolveUserId("device-M", "user-EXPLICIT", db)` — assert returns `"user-EXPLICIT"` (explicit user takes precedence over mapping)

All tests use direct calls to `createMapping`, `resolveUserId`, `getIdentityCluster` with the test DB instance passed explicitly — no mocking needed since these functions accept an optional `db` parameter.

## Sprint contract

- [ ] **Test check:** `pnpm test` passes with 0 failures
- [ ] **File check:** File `tests/integration/f7-identity-resolution.test.ts` exists
- [ ] **Test check:** Test "retroactive attribution" exists and passes — verifies anonymous events become attributed after `createMapping`, queries by user_id return all prior events
- [ ] **Test check:** Test "multiple devices same user" exists and passes — verifies events from 2+ devices are attributed to one user, identity cluster contains all devices
- [ ] **Test check:** Test "conflicting mapping rejection" exists and passes — verifies mapping to a different user returns conflict status, original mapping is preserved
- [ ] **Test check:** Test "identity resolution on read path" exists and passes — verifies `resolveUserId` returns mapped user for known device, null for unknown device, and explicit user takes precedence
- [ ] **Lint check:** `pnpm lint` exits 0
- [ ] **Type check:** `pnpm typecheck` exits 0
- [ ] **Build check:** `pnpm build` exits 0

## Risks and open questions

None. The identity resolution engine is fully implemented (F4) and its functions accept an explicit `db` parameter, making test isolation straightforward. The DB isolation pattern is well-established from F4/F5/F6 tests. The spec allows either API-level or direct-logic tests (Q5 in Open Questions) — we use direct-logic tests since the functions are pure and testable without mocking.
