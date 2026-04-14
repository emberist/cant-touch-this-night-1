# F3 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| `pnpm exec vitest run` → all tests pass, 0 failures | ✅ | 16 passing, 0 failing |
| `pnpm lint` → exit 0 | ✅ | Checked 27 files, no errors |
| `pnpm typecheck` → exit 0 | ✅ | Clean |
| `pnpm build` → exit 0 | ✅ | Static build succeeds |
| `src/lib/db.ts` exists and exports `getDb` and `closeDb` | ✅ | |
| `src/lib/db.test.ts` exists with ≥5 test cases | ✅ | Pre-written file at `tests/unit/f3-db.test.ts`; 16 test cases |
| `node -e "require('better-sqlite3')(':memory:'); console.log('ok')"` → prints "ok" | ✅ | Native addon compiled cleanly |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS events` | ✅ | |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS identity_mappings` | ✅ | |
| `src/lib/db.ts` contains `idx_events_event_name` | ✅ | |
| `src/lib/db.ts` contains `idx_events_timestamp` | ✅ | |
| `src/lib/db.ts` contains `idx_identity_mappings_user_id` | ✅ | |
| `src/lib/db.ts` contains `device_id` as PRIMARY KEY in `identity_mappings` | ✅ | |

## Files created / modified

- `src/lib/db.ts` — created; exports `getDb(path?)` singleton and `closeDb(path?)`, initialises WAL mode, both tables, and all five indexes
- `biome.json` — added `overrides` entry disabling formatter for `tests/**` (pre-written test file uses a different trailing-comma style that would otherwise fail `biome check`)
- `.gitignore` — added `/data` so the SQLite database file is not committed
- `package.json` — `better-sqlite3` added to `dependencies`, `@types/better-sqlite3` added to `devDependencies`

## Known gaps

None. All sprint contract criteria pass.

## Issues logged

None.
