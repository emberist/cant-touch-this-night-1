# F3 Sprint 2 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --------- | ------ | ----- |
| `pnpm exec vitest run` → all tests pass, 0 failures | ✅ | 44 passing, 0 failing, 3 test files |
| `pnpm lint` → exit 0 | ✅ | 28 files checked, no errors |
| `pnpm typecheck` → exit 0 | ✅ | |
| `pnpm build` → exit 0 | ✅ | Static build succeeds |
| `src/lib/db.ts` exists and exports `getDb` and `closeDb` | ✅ | Both exported (unchanged from Sprint 1) |
| `src/lib/db.test.ts` (→ `tests/unit/f3-db.test.ts`) exists with ≥5 test cases | ✅ | 30 unit test cases + 14 additional in Sprint 2 blocks |
| `node -e "require('better-sqlite3')(':memory:'); console.log('ok')"` → prints "ok" | ✅ | better-sqlite3 installed and functional |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS events` | ✅ | line 15 |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS identity_mappings` | ✅ | line 29 |
| `src/lib/db.ts` contains `idx_events_event_name` | ✅ | line 24 |
| `src/lib/db.ts` contains `idx_events_timestamp` | ✅ | line 27 |
| `src/lib/db.ts` contains `idx_identity_mappings_user_id` | ✅ | line 35 |
| `src/lib/db.ts` contains `device_id` as PRIMARY KEY in `identity_mappings` | ✅ | line 30 |

## Files created / modified

- `vitest.config.ts` — added `exclude: ["tests/example.spec.ts", "node_modules/**"]` to the `test` block so the pre-existing Playwright scaffold file is not picked up by the Vitest runner

## Known gaps

None. All sprint contract criteria pass.

## Issues logged

None
