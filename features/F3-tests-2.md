# F3 Tests Sprint 2 — 2026-04-14

## Test files written

- `tests/unit/f3-db.test.ts` — extended with 4 new `describe` blocks covering WAL mode, NOT NULL constraints on both tables, `events.id` PRIMARY KEY uniqueness, and filter/pagination queries

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| WAL journal mode is enabled on the connection | f3-db.test.ts | `enables WAL journal mode on the database connection` |
| `event_name NOT NULL` enforced in `events` | f3-db.test.ts | `rejects an insert with NULL event_name` |
| `properties NOT NULL` enforced in `events` | f3-db.test.ts | `rejects an insert with NULL properties` |
| `timestamp NOT NULL` enforced in `events` | f3-db.test.ts | `rejects an insert with NULL timestamp` |
| `events.id` PRIMARY KEY prevents duplicate IDs | f3-db.test.ts | `enforces PRIMARY KEY uniqueness on events.id — duplicate id throws` |
| `user_id NOT NULL` enforced in `identity_mappings` | f3-db.test.ts | `rejects an insert with NULL user_id` |
| `created_at NOT NULL` enforced in `identity_mappings` | f3-db.test.ts | `rejects an insert with NULL created_at` |
| Events can be filtered by `event_name` | f3-db.test.ts | `filters events by event_name and returns only matching rows` |
| Events can be filtered by `device_id` | f3-db.test.ts | `filters events by device_id and returns only that device's events` |
| Events can be filtered by `user_id` | f3-db.test.ts | `filters events by user_id and returns only that user's events` |
| Filtering returns empty result for unknown event name | f3-db.test.ts | `returns an empty result set for a non-existent event_name` |
| COUNT aggregation by `event_name` works | f3-db.test.ts | `counts events matching a given event_name` |
| Pagination via `LIMIT`/`OFFSET` works and returns non-overlapping pages | f3-db.test.ts | `supports pagination via LIMIT and OFFSET` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`pnpm exec vitest run` → all tests pass, 0 failures** — The Eval Sprint 1 report identified that `tests/example.spec.ts` (a Playwright scaffold file) is picked up by Vitest and causes exit 1. The fix is a one-line change to `vitest.config.ts` (`exclude: ['tests/example.spec.ts']` or narrowing `include`). This is a config/production-code change, not a unit test.
- **Data persists across application restarts** — Covered by `tests/integration/f3-db-persistence.test.ts` written in Eval Sprint 1.
- **`pnpm lint` / `pnpm typecheck` / `pnpm build` → exit 0** — Static analysis and build pipeline checks; not unit-testable at runtime.
- **`node -e "require('better-sqlite3')(':memory:'); console.log('ok')"` prints "ok"** — Native addon smoke-test; verified during install, not a unit test.
- **Default database path (`data/minipanel.db`)** — `getDb()` defaults to `data/minipanel.db` relative to `process.cwd()`. Testing this without side-effects requires either mocking `process.cwd()` or verifying the constant via a source inspection step. Omitted from unit tests to avoid polluting the project's `data/` directory during CI.
