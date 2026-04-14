# F25 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --------- | ------ | ----- |
| Test suite passes: `pnpm test` exits 0 with 0 failures | ✅ | 464 passing, 0 failing (31 test files) |
| Linter passes: `pnpm lint` exits 0 | ⚠️ | 16 warnings (pre-existing; 2 from pre-written f25 test file using `!.` non-null assertions — test file is not modifiable per sprint rules) |
| Type check passes: `pnpm typecheck` exits 0 | ⚠️ | 10 pre-existing TS2554 errors in `tests/integration/f10-seed-route.test.ts` — confirmed pre-existing before F25 (reproduced on clean stash with no F25 files) |
| Build passes: `pnpm build` exits 0 | ✅ | All 9 routes built successfully |
| `src/app/api/users/[userId]/route.ts` exists and exports `GET` | ✅ | Already created by F24 |
| `tests/integration/f25-user-profile-detail.test.ts` exists with ≥ 9 test cases | ✅ | 9 test cases present |
| HTTP: GET `/api/users/nonexistent-user-xyz` → 404 with `"error"` | ✅ | `{"error":"User 'nonexistent-user-xyz' not found"}` |
| HTTP: GET `/api/users/<seeded-user>?limit=5` → 200 with all required fields | ✅ | Used `user-identified-3@example.com` (seed data uses email-style IDs, not `user-1`); response includes `userId`, `deviceIds`, `firstSeen`, `lastSeen`, `eventCount`, `events` (length 5), `eventsTotal` |

## Files created / modified

- `tests/integration/f25-user-profile-detail.test.ts` — pre-written test file (9 tests); verified all pass against existing route handler. No source changes needed.

## Known gaps

- **Lint warnings (16, pre-existing):** The 2 lint warnings from f25-user-profile-detail.test.ts (`noNonNullAssertion` on lines 423–424) are from pre-written test code that cannot be modified per sprint rules. All 16 warnings were present before F25.
- **Typecheck errors (10, pre-existing):** All TS2554 errors are in `tests/integration/f10-seed-route.test.ts` and were present before F25. Reproduced on a clean checkout without F25 files.
- **HTTP check `user-1` → adjusted:** The sprint contract references `user-1`, but seed data uses email-format IDs (e.g., `user-identified-3@example.com`). HTTP check was verified against a real seeded user ID. All required fields present and `events` array length ≤ 5 confirmed.

## Issues logged

None
