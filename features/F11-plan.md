# F11 Plan

## Acceptance criteria
- [ ] Events are returned in reverse chronological order
- [ ] Each event includes a resolved identity field (identity resolution applied on read)
- [ ] Filtering by event name returns only matching events
- [ ] Pagination works correctly (limit and offset)
- [ ] Total count is returned alongside the event list
- [ ] Properties are returned as structured data
- [ ] A list of distinct event names is available
- [ ] Default page size and maximum page size are enforced

## Dependencies

Completed features this builds on: F1 (types), F2 (constants), F3 (storage), F4 (identity resolution), F5 (identity cluster), F6 (event ingestion POST route).

Exact file paths imported or extended:

- `src/lib/types/api.ts` — imports `EventQueryParams`, `EventQueryResponse`, `ResolvedEvent`, `EventNamesResponse`, `ApiErrorResponse`
- `src/lib/types/domain.ts` — imports `Event`, `PropertyValue`
- `src/lib/constants.ts` — imports `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`
- `src/lib/db.ts` — imports `getDb`
- `src/lib/identity.ts` — imports `resolveUserId`
- `src/app/api/events/route.ts` — **MODIFY** to add `GET` export alongside existing `POST`

## Files to create or modify

- MODIFY `src/app/api/events/route.ts` — add exported `GET` handler for event querying with pagination, filtering, and identity resolution
- CREATE `src/app/api/events/names/route.ts` — `GET` handler returning distinct event names
- CREATE `src/app/api/events/route.test.ts` — already exists; tests for `GET` will be added alongside existing `POST` tests (MODIFY)

## Implementation order

1. **Add `GET` handler to `src/app/api/events/route.ts`**
   - Parse query params from `request.url`: `eventName` (optional string filter), `limit` (optional number, default `DEFAULT_PAGE_SIZE`, clamped to `MAX_PAGE_SIZE`), `offset` (optional number, default 0)
   - Build SQL query against `events` table:
     - If `eventName` provided: `WHERE event_name = ?`
     - `ORDER BY timestamp DESC`
     - `LIMIT ? OFFSET ?`
   - Run a parallel `COUNT(*)` query (same WHERE clause) for `total`
   - For each row: parse `properties` from JSON string back to `Record<string, PropertyValue>`, call `resolveUserId(row.device_id, row.user_id)` to compute `resolvedUserId`
   - Map DB rows (snake_case) to `ResolvedEvent` (camelCase): `id`, `eventName`, `deviceId`, `userId`, `properties`, `timestamp`, `resolvedUserId`
   - Return `Response.json({ events, total } satisfies EventQueryResponse)`

2. **Create `src/app/api/events/names/route.ts`**
   - Export `GET` handler
   - Query `SELECT DISTINCT event_name FROM events ORDER BY event_name ASC`
   - Return `Response.json({ names } satisfies EventNamesResponse)`

3. **Add `GET` tests to `src/app/api/events/route.test.ts`**
   - Add a new `describe("GET /api/events", ...)` block using the same DB isolation pattern (mock `getDb`, unique temp file per test, schema init in `beforeEach`)
   - Import `GET` from `./route`
   - Tests:
     - Returns events in reverse chronological order (insert 3 events with known timestamps, assert order)
     - Each event includes `resolvedUserId` (insert device-only event, create identity mapping, query, assert resolvedUserId equals mapped user)
     - Filtering by eventName returns only matching events
     - Pagination with limit and offset (insert 5 events, request limit=2 offset=0, then offset=2, verify different events)
     - Total count is correct with and without filter
     - Properties are returned as parsed objects (not raw JSON strings)
     - Default page size is applied when no limit given
     - Limit is clamped to MAX_PAGE_SIZE

4. **Create tests for `src/app/api/events/names/route.ts`**
   - Create `src/app/api/events/names/route.test.ts`
   - Tests:
     - Returns distinct event names in alphabetical order
     - Returns empty array when no events exist

## Sprint contract

- [ ] Test suite passes with 0 failures: `pnpm test`
- [ ] Linter exits 0: `pnpm lint`
- [ ] Type check exits 0: `pnpm typecheck`
- [ ] Build exits 0: `pnpm build`
- [ ] File `src/app/api/events/route.ts` exports both `GET` and `POST` functions
- [ ] File `src/app/api/events/names/route.ts` exists and exports a `GET` function
- [ ] HTTP check: GET `http://localhost:<PORT>/api/events` returns JSON with `events` array and numeric `total` field
- [ ] HTTP check: GET `http://localhost:<PORT>/api/events?eventName=Page%20Viewed` returns JSON where every event in `events` has `eventName` equal to `"Page Viewed"`
- [ ] HTTP check: GET `http://localhost:<PORT>/api/events?limit=2&offset=0` returns JSON with `events` array of length <= 2
- [ ] HTTP check: GET `http://localhost:<PORT>/api/events/names` returns JSON with a `names` array of strings
- [ ] HTTP check: GET `http://localhost:<PORT>/api/events` — every object in `events` has a `resolvedUserId` key (string or null)
- [ ] HTTP check: GET `http://localhost:<PORT>/api/events` — every object in `events` has `properties` as an object (not a raw JSON string)

## Risks and open questions

None. All contracts (`EventQueryParams`, `EventQueryResponse`, `ResolvedEvent`, `EventNamesResponse`), constants (`DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`), storage schema, and identity resolution functions are already defined and tested. The GET handler is additive to the existing route file and introduces no ambiguity.
