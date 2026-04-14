# F29 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/saved-queries/route.test.ts` — GET handler (shape, type filter, ordering, config deserialization) and POST handler (happy path, persistence, validation errors). Also contains type smoke tests for `SavedQuery`, `SavedQueryType`, `SavedQueryCreateRequest`, `SavedQueryListResponse`.
- `src/app/api/saved-queries/[id]/route.test.ts` — DELETE handler (success, row removal, isolation, 404 for missing id).
- `src/lib/db.saved-queries.test.ts` — `initSchema()` creates the `saved_queries` table with correct columns + index; `clearAllData()` deletes rows from `saved_queries` atomically with the other tables.

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `src/lib/db.ts` contains `saved_queries` | `db.saved-queries.test.ts` | "creates the saved_queries table on first connection" |
| `saved_queries` table has expected columns | `db.saved-queries.test.ts` | "saved_queries table has the expected columns" |
| `id` is primary key | `db.saved-queries.test.ts` | "id column is the primary key" |
| Index on `type` column | `db.saved-queries.test.ts` | "creates an index on the type column" |
| `clearAllData()` deletes from `saved_queries` | `db.saved-queries.test.ts` | "deletes all rows from saved_queries" |
| `clearAllData()` is atomic across all tables | `db.saved-queries.test.ts` | "clears saved_queries in the same transaction as events and identity_mappings" |
| `domain.ts` exports `SavedQueryType` | `route.test.ts` | "SavedQueryType accepts 'trends' and 'funnel'" |
| `domain.ts` exports `SavedQuery` | `route.test.ts` | "SavedQuery interface has the expected fields" |
| `api.ts` exports `SavedQueryCreateRequest` | `route.test.ts` | "SavedQueryCreateRequest interface has name, type, config" |
| `api.ts` exports `SavedQueryListResponse` | `route.test.ts` | "SavedQueryListResponse interface wraps a queries array" |
| `route.ts` exports `GET` and `POST` | `route.test.ts` | (import statement — fails if not exported) |
| `[id]/route.ts` exports `DELETE` | `[id]/route.test.ts` | (import statement — fails if not exported) |
| POST valid → response contains `id` | `route.test.ts` | "returns a success response containing an id string when given valid input" |
| POST persists to database | `route.test.ts` | "persists the saved query to the saved_queries table" |
| POST missing name → 400 | `route.test.ts` | "returns 400 when name is missing" |
| POST empty name → 400 | `route.test.ts` | "returns 400 when name is an empty string" |
| POST invalid type → 400 | `route.test.ts` | "returns 400 when type is an invalid value" |
| POST missing type → 400 | `route.test.ts` | "returns 400 when type is missing" |
| POST accepts "trends" | `route.test.ts` | "accepts 'trends' as a valid type" |
| POST accepts "funnel" | `route.test.ts` | "accepts 'funnel' as a valid type" |
| POST generates distinct ids | `route.test.ts` | "each POST creates a distinct id" |
| GET returns `{ queries: [] }` shape | `route.test.ts` | "returns 200 with a top-level 'queries' array when no saved queries exist" |
| GET filters by `?type=trends` | `route.test.ts` | "returns only queries of the requested type when type=trends" |
| GET filters by `?type=funnel` | `route.test.ts` | "returns only queries of the requested type when type=funnel" |
| GET orders by created_at DESC | `route.test.ts` | "returns queries ordered by created_at DESC (newest first)" |
| GET query has id/name/type/config/createdAt | `route.test.ts` | "each returned query has id, name, type, config, and createdAt fields" |
| GET config is structured object | `route.test.ts` | "config field is returned as a structured object (not a raw JSON string)" |
| POST → GET roundtrip | `route.test.ts` | "the POSTed query is retrievable via GET" |
| DELETE existing id → success | `[id]/route.test.ts` | "returns a success response for an existing saved query id" |
| DELETE removes the row | `[id]/route.test.ts` | "removes the row from the saved_queries table" |
| DELETE does not affect other rows | `[id]/route.test.ts` | "does not affect other rows when deleting a specific query" |
| DELETE non-existent id → 404 | `[id]/route.test.ts` | "returns 404 when the id does not exist" |
| DELETE non-existent id has error field | `[id]/route.test.ts` | "returns 404 with an error field when the id does not exist" |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`HTTP check: POST http://localhost:3000/api/saved-queries ... → response contains "id"`** — requires a running Next.js server; cannot be verified without spawning the server process.
- **`HTTP check: GET http://localhost:3000/api/saved-queries?type=trends → response contains "queries"`** — same reason.
- **`HTTP check: GET http://localhost:3000/insights → response contains "saved"`** — requires a running server and tests the rendered HTML of the Insights page. Verifies that the `SavedQueriesDropdown` component is rendered; not testable as a pure unit test since it depends on the full Next.js rendering pipeline.
- **`HTTP check: GET http://localhost:3000/funnels → response contains "saved"`** — same reason as above for the Funnels page.
- **`pnpm test` passes** — integration check; all unit tests fail until the generator implements the production code.
- **`pnpm build` passes** — compile-time check; not a unit test.
- **`pnpm lint` passes** — static analysis; not a unit test.
- **`pnpm typecheck` passes** — TypeScript type correctness; verified at compile time, not runtime.

## Notes for the generator

- Dynamic route DELETE handler must use `{ params }: { params: Promise<{ id: string }> }` with `await params` — matching the Next.js 15+ convention already used in `src/app/api/users/[userId]/route.ts`.
- The `config` field in saved_queries is stored as a JSON string in SQLite and must be parsed before returning from GET (see "config field is returned as a structured object" test).
- `clearAllData()` in `src/lib/db.ts` must include `DELETE FROM saved_queries` inside the existing transaction.
- The `onLoad(config)` callback in the UI components should apply sensible defaults for any missing config keys (defensive spread) to handle saved queries created before new fields were added.
