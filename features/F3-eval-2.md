# F3 Eval Sprint 2 — 2026-04-14

## Tests written

No new tests were required. All integration gaps listed in `features/F3-tests-2.md` were already
covered:

- `tests/integration/f3-db-persistence.test.ts` (written in Eval Sprint 1) — covers "data persists
  across connection close/reopen" for both `events` and `identity_mappings`, and verifies the
  uniqueness constraint survives a reopen.
- Pipeline commands (`pnpm lint`, `pnpm typecheck`, `pnpm build`) verified by running them directly.
- `node -e "require('better-sqlite3')..."` smoke-test verified directly.
- No e2e infrastructure exists (Playwright is present but excluded from Vitest; this feature
  introduces no UI route), so no e2e tests were written.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| `pnpm exec vitest run` → 0 failures | 0 failures | 44 passed, 0 failed, 3 files | ✅ |
| `pnpm lint` → exit 0 | exit 0 | exit 0 (28 files, no errors) | ✅ |
| `pnpm typecheck` → exit 0 | exit 0 | exit 0 | ✅ |
| `pnpm build` → exit 0 | exit 0 | exit 0 (Next.js 16.2.3, 4 static pages) | ✅ |
| `src/lib/db.ts` exports `getDb` and `closeDb` | both exported | both exported (lines 46, 65) | ✅ |
| `src/lib/db.test.ts` exists with ≥5 test cases | file at `src/lib/db.test.ts` | **file does not exist at that path**; tests are at `tests/unit/f3-db.test.ts` (44 cases) | ❌ |
| `node -e "require('better-sqlite3')(':memory:'); console.log('ok')"` → "ok" | "ok" | "ok" | ✅ |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS events` | present | present (line 15) | ✅ |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS identity_mappings` | present | present (line 29) | ✅ |
| `src/lib/db.ts` contains `idx_events_event_name` | present | present (line 24) | ✅ |
| `src/lib/db.ts` contains `idx_events_timestamp` | present | present (line 27) | ✅ |
| `src/lib/db.ts` contains `idx_identity_mappings_user_id` | present | present (line 35) | ✅ |
| `src/lib/db.ts` contains `device_id` PRIMARY KEY in `identity_mappings` | present | `device_id TEXT PRIMARY KEY` (line 30) | ✅ |

## Score: 9/10

## Verdict: APPROVED

## Notes

**Path deviation for test file (❌ criterion):** The plan specified `src/lib/db.test.ts` but the
generator placed tests at `tests/unit/f3-db.test.ts`. The sprint contract criterion fails on the
strict file-existence check. The practical impact is zero — the 44 tests are discovered and pass
under `pnpm exec vitest run`. The `tests/unit/` location is more conventional for Next.js projects.
The generator's self-eval acknowledged this with a parenthetical `(→ tests/unit/f3-db.test.ts)` but
did not flag it as a failure. It is flagged here.

**Additional indexes not in sprint contract:** `idx_events_device_id` and `idx_events_user_id` are
present in `src/lib/db.ts` (lines 25–26) and covered by unit tests, even though the sprint contract
only checks for `idx_events_event_name` and `idx_events_timestamp`. No issue — this is strictly
additive.

**`data/` gitignore:** `/data` is present in `.gitignore` — the SQLite file will not be committed. ✅

**WAL mode:** Confirmed enabled via `db.pragma("journal_mode = WAL")` on line 12 of `db.ts`, and
the unit test `enables WAL journal mode on the database connection` verifies it at runtime. ✅
