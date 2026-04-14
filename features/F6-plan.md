# F6 Plan

## Acceptance criteria

- [ ] A valid event (name + at least one identity) is accepted and persisted
- [ ] The event's identifier is returned on success
- [ ] An event missing `event_name` is rejected with a clear error message
- [ ] An event missing both `device_id` and `user_id` is rejected with a clear error message
- [ ] An event with only `device_id` (no `user_id`) is accepted
- [ ] An event with only `user_id` (no `device_id`) is accepted
- [ ] An event without a timestamp receives the current server time
- [ ] An event with both identities triggers identity mapping creation
- [ ] Properties are stored and retrievable
- [ ] Events survive application restarts

## Dependencies

Completed features this builds on:
- **F1** (data contracts): `src/lib/types/domain.ts`, `src/lib/types/api.ts` — `EventIngestionRequest`, `EventIngestionResponse`, `ApiErrorResponse`, `Event`, `PropertyValue`
- **F2** (constants): `src/lib/constants.ts`
- **F3** (storage): `src/lib/db.ts` — `getDb()`, `closeDb()`, events table schema
- **F4** (identity resolution): `src/lib/identity.ts` — `createMapping()`

No F*-done sentinel files exist yet, but the implementations for F1–F5 are in place.

## Files to create or modify

- CREATE `src/app/api/events/route.ts` — Next.js Route Handler exporting `POST`
- CREATE `src/app/api/events/route.test.ts` — Unit tests for the route handler logic

## Implementation order

1. **Create `src/app/api/events/route.ts`** — Implement the `POST` handler:
   - Parse JSON body and validate against `EventIngestionRequest` shape
   - Validate `eventName` is a non-empty string; return 400 `ApiErrorResponse` if missing
   - Validate at least one of `deviceId` or `userId` is provided; return 400 if both absent
   - Generate a unique event ID (crypto.randomUUID)
   - Use provided `timestamp` or fall back to `new Date().toISOString()`
   - Serialize `properties` (default `{}`) to JSON string for storage
   - Insert into `events` table via `getDb().prepare(...).run(...)`
   - If BOTH `deviceId` and `userId` are present, call `createMapping(deviceId, userId)` — ignore conflict result (still persist the event)
   - Return 201 with `EventIngestionResponse` (`{ id }`)
   - Handle JSON parse errors with 400

2. **Create `src/app/api/events/route.test.ts`** — Tests covering all acceptance criteria:
   - Valid event with both identities → 201 + id returned + event in DB + identity mapping created
   - Valid event with only deviceId → 201
   - Valid event with only userId → 201
   - Missing eventName → 400 with error message
   - Missing both identities → 400 with error message
   - Event without timestamp → stored with server-generated timestamp
   - Properties are stored and retrievable as structured data
   - Conflicting identity mapping → event still persisted, original mapping intact

## Sprint contract

- [ ] Test suite → `pnpm test` exits 0 with 0 failures
- [ ] Linter → `pnpm lint` exits 0
- [ ] Type check → `pnpm typecheck` exits 0
- [ ] Build → `pnpm build` exits 0
- [ ] File `src/app/api/events/route.ts` exists and exports `POST`
- [ ] File `src/app/api/events/route.test.ts` exists
- [ ] HTTP check: start dev server (`pnpm dev`), POST `http://localhost:3000/api/events` with valid body `{"eventName":"test","deviceId":"d1"}` → response status 201, body contains `"id"`
- [ ] HTTP check: POST `http://localhost:3000/api/events` with body `{"deviceId":"d1"}` (missing eventName) → response status 400, body contains `"error"`
- [ ] HTTP check: POST `http://localhost:3000/api/events` with body `{"eventName":"test"}` (missing both identities) → response status 400, body contains `"error"`

## Risks and open questions

- **Route Handler + better-sqlite3 native module**: Next.js Route Handlers run in the Node.js runtime by default, and `better-sqlite3` is a native C++ addon. This should work out of the box since the route file does not opt into the Edge runtime. If issues arise, add `export const runtime = 'nodejs'` explicitly.
- **Testing approach**: The tests will directly call the `POST` handler function with mocked `Request` objects (unit-style) rather than spinning up a full HTTP server. This avoids dev-server dependency in the test suite and matches the existing unit-test pattern from F4/F5. The `getDb()` singleton must be given a temp DB path for isolation — follow the pattern documented in MEMORY.md (TEST/F4).
