# F6 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/events/route.test.ts` — covers all unit-testable acceptance criteria: 201/400 responses, DB persistence, identity mapping creation, timestamp handling, property storage, conflicting-mapping guard, invalid JSON, unique IDs.

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Valid event returns 201 + id | route.test.ts | returns 201 and an id for a valid event with both deviceId and userId |
| Event persisted to DB | route.test.ts | persists the event to the database with correct fields |
| Identity mapping created (both IDs present) | route.test.ts | creates an identity mapping when both deviceId and userId are present |
| Only deviceId accepted → 201 | route.test.ts | returns 201 for a valid event with only deviceId |
| No mapping when only deviceId | route.test.ts | does not create an identity mapping when only deviceId is provided |
| Only userId accepted → 201 | route.test.ts | returns 201 for a valid event with only userId |
| Missing eventName → 400 + error field | route.test.ts | rejects a request missing eventName with status 400 |
| Empty eventName → 400 | route.test.ts | rejects a request with an empty string eventName with status 400 |
| Missing both identities → 400 + error field | route.test.ts | rejects a request missing both deviceId and userId with status 400 |
| No timestamp → server time stored | route.test.ts | stores a server-generated timestamp when none is provided |
| Explicit timestamp stored as-is | route.test.ts | stores the provided timestamp when one is supplied |
| Properties round-trip as structured data | route.test.ts | stores properties as serialised JSON and round-trips them correctly |
| Empty properties → {} stored | route.test.ts | stores an empty object when no properties are provided |
| Conflicting mapping → event still accepted (201) | route.test.ts | still accepts the event when the identity mapping would conflict |
| Conflicting mapping → original mapping preserved | route.test.ts | preserves the original mapping when a conflicting mapping is attempted |
| Invalid JSON → 400 | route.test.ts | returns 400 for a request with invalid JSON |
| Each event gets a unique id | route.test.ts | generates a unique id for each event |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP smoke check (valid event → 201)** — requires a running `pnpm dev` server; curl `POST /api/events` with a valid body and assert status 201 + `"id"` in response body.
- **HTTP smoke check (missing eventName → 400)** — same server requirement; assert status 400 + `"error"` field.
- **HTTP smoke check (missing both identities → 400)** — same server requirement; assert status 400 + `"error"` field.
- **Events survive application restarts** — requires stopping and restarting the server process and confirming the event is still queryable; not expressible as a unit test.
