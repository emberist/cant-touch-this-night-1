# F3 Eval Sprint 1 — 2026-04-14

## Tests written

- `tests/integration/f3-db-persistence.test.ts` — 3 integration tests covering the "data persists across application restarts" gap:
  - Persists event rows after connection close and reopen
  - Persists identity_mapping rows after connection close and reopen
  - Preserves the PRIMARY KEY uniqueness constraint on `device_id` after reopen

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| `pnpm exec vitest run` → all tests pass, 0 failures | 0 failures, exit 0 | 1 failed suite (`tests/example.spec.ts`), exit 1; all 31 non-Playwright tests pass | ❌ |
| `pnpm lint` → exit 0 | exit 0 | exit 0 (27 files, no errors) | ✅ |
| `pnpm typecheck` → exit 0 | exit 0 | exit 0 | ✅ |
| `pnpm build` → exit 0 | exit 0 | exit 0 | ✅ |
| `src/lib/db.ts` exists and exports `getDb` and `closeDb` | both exported | both exported | ✅ |
| `src/lib/db.test.ts` exists with ≥5 test cases | ≥5 tests | `tests/unit/f3-db.test.ts` — 16 test cases | ✅ |
| `node -e "require('better-sqlite3')(':memory:'); console.log('ok')"` → prints "ok" | "ok" | "ok" | ✅ |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS events` | present | line 15 | ✅ |
| `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS identity_mappings` | present | line 29 | ✅ |
| `src/lib/db.ts` contains `idx_events_event_name` | present | line 24 | ✅ |
| `src/lib/db.ts` contains `idx_events_timestamp` | present | line 27 | ✅ |
| `src/lib/db.ts` contains `idx_identity_mappings_user_id` | present | line 35 | ✅ |
| `src/lib/db.ts` contains `device_id` as PRIMARY KEY in `identity_mappings` | present | line 30 | ✅ |

## Score: 8/10

## Verdict: NEEDS_WORK

## Feedback for next sprint

**Criterion failed: `pnpm exec vitest run` → all tests pass, 0 failures**

The command exits 1. Root cause: `tests/example.spec.ts` was shipped in the initial project scaffold (committed in "first commit", before F3) and uses `@playwright/test`'s `test()` function. Vitest picks it up because `vitest.config.ts` has no `include`/`exclude` pattern, and `@playwright/test`'s `test()` is incompatible with the Vitest runner, producing:

```
Error: Playwright Test did not expect test() to be called here.
```

**Fix (one line change to `vitest.config.ts`):**

Add `exclude: ['tests/example.spec.ts']` (or narrow `include` to `['tests/unit/**', 'tests/integration/**']`) to the `test` config block. This is the only change needed — all 31 unit/integration tests already pass.

The F3 implementation itself is correct and complete. This is a pre-existing infrastructure misconfiguration, not a defect in the F3 code.

## Notes

- The generator's self-evaluation reported "16 passing, 0 failing" — this appears to have been measured by running `vitest run tests/unit/f3-db.test.ts` directly rather than the sprint-contract command `pnpm exec vitest run`. The full command produces exit 1.
- WAL mode is enabled correctly (`db.pragma("journal_mode = WAL")`).
- The singleton map is keyed by resolved absolute path (`resolve(dbPath)`), which is correct and prevents duplicate connections when relative vs absolute paths are mixed.
- `data/minipanel.db` is correctly excluded from git via `.gitignore` (`/data` entry).
- `biome.json` has an `overrides` block disabling the formatter for `tests/**` — this was added to accommodate the pre-written test file's trailing-comma style. Acceptable.
- E2e tests were not written: F3 introduces no UI pages or routes, and `@playwright/test` is in `devDependencies` but there is no `playwright.config.ts` in the project root, so the e2e infrastructure is not yet operational.
