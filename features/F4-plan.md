# F4 Plan

## Acceptance criteria

- [ ] A new device→user mapping can be created
- [ ] Creating a mapping retroactively attributes all prior anonymous events from that device to the user
- [ ] Attempting to map a device to a different user than its existing mapping is rejected
- [ ] Mapping the same device to the same user again is a no-op (idempotent)
- [ ] Resolving identity for a known device returns the mapped user
- [ ] Resolving identity for an unknown device returns null
- [ ] Resolving identity when a user identity is explicitly provided returns that user identity directly
- [ ] Multiple devices can map to the same user
- [ ] The identity cluster for a user returns all linked device identities

## Dependencies

Completed features: F1 (`features/F1-done.md`), F2 (`features/F2-done.md`), F3 (`features/F3-done.md`).

Exact file paths imported or extended:
- `src/lib/db.ts` — `getDb()` and `closeDb()` for database access; schema defines `events` and `identity_mappings` tables
- `src/lib/types/domain.ts` — `Event`, `IdentityMapping` types
- `src/lib/types/api.ts` — API contracts (not directly used in this task but shapes align)
- `src/lib/types/index.ts` — barrel re-exports
- `src/lib/constants.ts` — shared constants

## Files to create or modify

- CREATE `src/lib/identity.ts` — Identity resolution engine: `createMapping`, `resolveUserId`, `getIdentityCluster`, `retroactivelyAttribute` logic
- CREATE `src/lib/identity.test.ts` — Vitest tests covering all 9 acceptance criteria

## Implementation order

1. **Create `src/lib/identity.ts` — `createMapping` function**
   - Accepts `deviceId: string` and `userId: string` and an optional `db` parameter (defaults to `getDb()`).
   - Checks if a mapping already exists for this `deviceId`:
     - If mapped to the **same** `userId`: return a success result indicating no-op (idempotent).
     - If mapped to a **different** `userId`: return a rejection result (do not throw). The original mapping stays intact.
     - If **no mapping exists**: insert the new mapping into `identity_mappings` with `created_at` as current ISO timestamp, then retroactively update all events that have this `deviceId` and a NULL `user_id` — set their `user_id` to the new `userId`. Both operations must run inside a single SQLite transaction for atomicity.
   - Return a result object indicating success (with count of retroactively updated events), no-op, or conflict.

2. **Create `src/lib/identity.ts` — `resolveUserId` function**
   - Accepts `deviceId: string | null` and `userId: string | null` and an optional `db` parameter.
   - If `userId` is provided (non-null), return `userId` directly (explicit identity takes precedence).
   - If only `deviceId` is provided, look up the `identity_mappings` table:
     - If a mapping exists, return the mapped `userId`.
     - If no mapping exists, return `null` (anonymous).
   - If both are null, return `null`.

3. **Create `src/lib/identity.ts` — `getIdentityCluster` function**
   - Accepts `userId: string` and an optional `db` parameter.
   - Queries `identity_mappings` for all rows where `user_id = userId`.
   - Returns an array of `deviceId` strings.

4. **Create `src/lib/identity.test.ts` — tests for all acceptance criteria**
   - Each test uses a fresh in-memory or temporary SQLite database (via `getDb(':memory:')` or a temp file path) and calls `closeDb()` in `afterEach`.
   - **Test: create a new mapping** — Call `createMapping('device-A', 'user-1')`, verify the mapping exists in `identity_mappings`.
   - **Test: retroactive attribution** — Insert 3 events with `device_id='device-A'` and `user_id=NULL`. Call `createMapping('device-A', 'user-1')`. Query events for `user_id='user-1'` — all 3 should be returned.
   - **Test: idempotent re-mapping** — Call `createMapping('device-A', 'user-1')` twice. Second call should succeed as no-op without errors. Mapping count for 'device-A' should still be exactly 1.
   - **Test: conflicting mapping rejected** — Call `createMapping('device-A', 'user-1')`, then `createMapping('device-A', 'user-2')`. Second call returns a conflict result. The mapping for 'device-A' still points to 'user-1'.
   - **Test: resolve identity — mapped device** — Create mapping `device-A → user-1`. Call `resolveUserId('device-A', null)` → returns `'user-1'`.
   - **Test: resolve identity — unmapped device** — Call `resolveUserId('device-X', null)` → returns `null`.
   - **Test: resolve identity — explicit user takes precedence** — Call `resolveUserId('device-A', 'user-explicit')` → returns `'user-explicit'` regardless of any mapping.
   - **Test: multiple devices to same user** — Create `device-A → user-1` and `device-B → user-1`. Call `getIdentityCluster('user-1')` → returns `['device-A', 'device-B']` (order-independent).
   - **Test: identity cluster for unknown user** — Call `getIdentityCluster('user-unknown')` → returns `[]`.

## Sprint contract

- [ ] `pnpm test` → all tests pass, 0 failures
- [ ] `pnpm lint` → exit 0
- [ ] `pnpm typecheck` → exit 0
- [ ] `pnpm build` → exit 0
- [ ] File `src/lib/identity.ts` exists and exports `createMapping`
- [ ] File `src/lib/identity.ts` exists and exports `resolveUserId`
- [ ] File `src/lib/identity.ts` exists and exports `getIdentityCluster`
- [ ] File `src/lib/identity.test.ts` exists and contains at least 9 test cases
- [ ] Test check: `pnpm test -- src/lib/identity.test.ts` passes with 0 failures

## Risks and open questions

- **Transaction atomicity:** The retroactive update (setting `user_id` on anonymous events) and the mapping insert must be wrapped in a `better-sqlite3` transaction (`db.transaction()`). If either fails, neither should commit. `better-sqlite3` transactions are synchronous and straightforward, so this is low risk.
- **`getDb` with custom path for tests:** Tests need isolated databases. The `getDb()` function already accepts an optional `dbPath` parameter and `closeDb()` cleans up. Tests should use unique temp paths or `:memory:` to avoid interfering with each other or the dev database. Note: `:memory:` databases are independent per `getDb` call since the singleton key is the resolved path — verify that `resolve(':memory:')` doesn't collide across tests, or use unique temp file paths instead.
