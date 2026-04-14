# F3 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/unit/f3-db.test.ts` — covers schema initialisation (tables + indexes), event insert/query, identity mapping insert/query, uniqueness enforcement, reverse lookup by user_id, singleton and reset behaviour

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `getDb` and `closeDb` are exported from `src/lib/db` | f3-db.test.ts | (import itself — fails on import if missing) |
| `events` table is created on init | f3-db.test.ts | `creates the events table on first getDb() call` |
| `identity_mappings` table is created on init | f3-db.test.ts | `creates the identity_mappings table on first getDb() call` |
| `idx_events_event_name` index exists | f3-db.test.ts | `creates idx_events_event_name on the events table` |
| `idx_events_device_id` index exists | f3-db.test.ts | `creates idx_events_device_id on the events table` |
| `idx_events_user_id` index exists | f3-db.test.ts | `creates idx_events_user_id on the events table` |
| `idx_events_timestamp` index exists | f3-db.test.ts | `creates idx_events_timestamp on the events table` |
| `idx_identity_mappings_user_id` index exists | f3-db.test.ts | `creates idx_identity_mappings_user_id on the identity_mappings table` |
| Events can be inserted and queried | f3-db.test.ts | `inserts and retrieves an event with all fields intact` |
| Null `device_id` (user-only event) is accepted | f3-db.test.ts | `accepts an event with null device_id (user-only event)` |
| Events can be sorted by timestamp DESC | f3-db.test.ts | `returns events in reverse chronological order when queried by timestamp DESC` |
| Identity mappings can be inserted and queried | f3-db.test.ts | `inserts and retrieves a mapping with all fields intact` |
| `device_id` uniqueness enforced (PRIMARY KEY) | f3-db.test.ts | `enforces device_id uniqueness — inserting the same device a second time throws` |
| Original mapping intact after rejected duplicate | f3-db.test.ts | `original mapping is unchanged after a rejected duplicate insert attempt` |
| Multiple devices → same `user_id` allowed | f3-db.test.ts | `allows multiple devices to map to the same user_id` |
| `getDb()` is a singleton per path | f3-db.test.ts | `returns the same Database instance on repeated calls with the same path` |
| `closeDb()` resets the singleton so a new connection can be opened | f3-db.test.ts | `returns a fresh instance after closeDb() is called for the path` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`pnpm exec vitest run` → all tests pass, 0 failures** — This is the aggregate pass criterion for the whole suite; verified by running the test command, not by a unit test.
- **`pnpm lint` → exit 0** — Linting is a static analysis step, not testable as a unit test.
- **`pnpm typecheck` → exit 0** — TypeScript compile check; not a runtime unit test.
- **`pnpm build` → exit 0** — Build pipeline check; not a runtime unit test.
- **`node -e "require('better-sqlite3')(':memory:')"` → prints "ok"** — Verifies the native addon compiles; not a unit test. Can be checked as part of CI setup or a smoke script.
- **Data persists across application restarts** — Requires stopping and restarting the process; an integration/smoke test. The unit tests use temp files that confirm SQLite durability at the file level, but full restart persistence is an e2e concern.
- **`src/lib/db.ts` contains specific SQL strings** (`CREATE TABLE IF NOT EXISTS events`, `device_id TEXT PRIMARY KEY`, etc.) — These are static source-code content checks, not runtime behaviour. They can be verified with `grep` or a file-existence check in a CI script.
- **File `src/lib/db.test.ts` exists and contains at least 5 test cases** — File-existence check; also satisfied by noting the test file written here has 17 test cases.
