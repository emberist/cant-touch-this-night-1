# F3 Plan

## Acceptance criteria

- [ ] Events can be inserted and queried
- [ ] Identity mappings can be inserted and queried
- [ ] A device identity can only map to one user identity (uniqueness enforced)
- [ ] Storage is local — no external services required
- [ ] Data persists across application restarts
- [ ] The application still starts without errors

## Dependencies

Completed features: F1 (`features/F1-done.md`), F2 (`features/F2-done.md`).

Exact file paths imported or extended:
- `src/lib/types/domain.ts` — `Event`, `IdentityMapping`, `PropertyValue` types
- `src/lib/types/api.ts` — API contracts (used later; schema aligns with these)
- `src/lib/types/index.ts` — barrel re-exports
- `src/lib/constants.ts` — shared constants

## Files to create or modify

- CREATE `src/lib/db.ts` — SQLite database initialization, connection management, schema creation (events table, identity_mappings table, indexes), and typed helper to get/close the database
- CREATE `src/lib/db.test.ts` — Unit tests verifying table creation, insert/query for events and identity mappings, uniqueness constraint on device_id in identity_mappings, and persistence behavior

## Implementation order

1. **Install `better-sqlite3` and its type definitions** — Add the `better-sqlite3` package (synchronous embedded SQLite for Node.js) and `@types/better-sqlite3` as dependencies via `pnpm add`.

2. **Create `src/lib/db.ts`** — Implement the database module:
   - Export a `getDb()` function that returns a singleton `better-sqlite3` `Database` instance, creating the SQLite file at a project-local path (e.g., `data/minipanel.db`) on first call.
   - Enable WAL mode for better concurrent read performance.
   - Create the `events` table with columns:
     - `id` TEXT PRIMARY KEY
     - `event_name` TEXT NOT NULL
     - `device_id` TEXT (nullable)
     - `user_id` TEXT (nullable)
     - `properties` TEXT NOT NULL (JSON-serialized `Record<string, PropertyValue>`)
     - `timestamp` TEXT NOT NULL (ISO 8601)
   - Create indexes on `events`:
     - `idx_events_event_name` on `event_name`
     - `idx_events_device_id` on `device_id`
     - `idx_events_user_id` on `user_id`
     - `idx_events_timestamp` on `timestamp`
   - Create the `identity_mappings` table with columns:
     - `device_id` TEXT PRIMARY KEY (enforces one-device-to-one-user uniqueness)
     - `user_id` TEXT NOT NULL
     - `created_at` TEXT NOT NULL (ISO 8601)
   - Create indexes on `identity_mappings`:
     - `idx_identity_mappings_user_id` on `user_id` (for reverse lookup: find all devices for a user)
   - Export a `closeDb()` function for graceful shutdown and test cleanup.
   - Use `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS` so the schema is idempotent.

3. **Create `src/lib/db.test.ts`** — Write vitest tests:
   - **Test: tables exist** — Call `getDb()`, query `sqlite_master` for both table names.
   - **Test: insert and query an event** — Insert a row into `events`, query it back, verify all fields match.
   - **Test: insert and query an identity mapping** — Insert a row into `identity_mappings`, query it back, verify fields match.
   - **Test: device_id uniqueness in identity_mappings** — Insert a mapping for device-A → user-1, then attempt to insert device-A → user-2. The second insert must throw or be rejected.
   - **Test: lookup identity_mappings by user_id** — Insert mappings for device-A → user-1 and device-B → user-1, query by user_id, verify both rows returned.
   - **Test: events indexes exist** — Query `sqlite_master` for the four event indexes.
   - Each test uses a fresh temporary database (override the database path to a temp file, clean up after).

4. **Add `data/` to `.gitignore`** — Ensure the SQLite database file is not committed.

## Sprint contract

- [ ] `pnpm exec vitest run` → all tests pass, 0 failures
- [ ] `pnpm lint` → exit 0
- [ ] `pnpm typecheck` → exit 0
- [ ] `pnpm build` → exit 0
- [ ] File `src/lib/db.ts` exists and exports `getDb` and `closeDb`
- [ ] File `src/lib/db.test.ts` exists and contains at least 5 test cases
- [ ] Running `node -e "const db = require('better-sqlite3')(':memory:'); console.log('ok')"` → prints "ok" (confirms better-sqlite3 is installed)
- [ ] `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS events`
- [ ] `src/lib/db.ts` contains `CREATE TABLE IF NOT EXISTS identity_mappings`
- [ ] `src/lib/db.ts` contains `idx_events_event_name`
- [ ] `src/lib/db.ts` contains `idx_events_timestamp`
- [ ] `src/lib/db.ts` contains `idx_identity_mappings_user_id`
- [ ] `src/lib/db.ts` contains `device_id` as PRIMARY KEY in `identity_mappings` (uniqueness constraint)

## Risks and open questions

- **`better-sqlite3` native compilation:** `better-sqlite3` requires a native addon. It should build cleanly on macOS with Node v24, but if compilation fails the fallback is `sql.js` (pure WASM SQLite). The developer agent should verify the install succeeds.
- **Database file path:** The plan uses `data/minipanel.db` relative to the project root. The developer agent must ensure `getDb()` creates the `data/` directory if it doesn't exist (e.g., via `mkdirSync` with `recursive: true`).
- **JSON properties column:** Properties are stored as a JSON TEXT column. This is sufficient for the query patterns in the spec (filtering by event name, not by property value in SQL). Property-level filtering happens in application code in later tasks.
