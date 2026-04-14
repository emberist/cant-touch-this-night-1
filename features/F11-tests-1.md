# F11 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/events/route.test.ts` — new `describe("GET /api/events", ...)` block appended to the existing POST test file; covers reverse-chronological ordering, resolvedUserId population, eventName filtering, pagination, total count, properties shape, default page size, and MAX_PAGE_SIZE clamping
- `src/app/api/events/names/route.test.ts` — new file covering the GET /api/events/names endpoint: empty array on empty DB, distinct alphabetical names, deduplication, response shape

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Events returned in reverse chronological order | `route.test.ts` | `returns events in reverse chronological order (newest first)` |
| Each event includes resolvedUserId (null for anonymous) | `route.test.ts` | `includes a resolvedUserId of null for an anonymous event with no mapping` |
| Each event includes resolvedUserId (mapped device → user) | `route.test.ts` | `includes resolvedUserId populated from the identity mapping for a mapped device` |
| Each event includes resolvedUserId (explicit userId takes precedence) | `route.test.ts` | `includes the explicit userId as resolvedUserId when the event carries a user identity` |
| Filtering by eventName returns only matching events | `route.test.ts` | `returns only events matching the provided eventName filter` |
| No filter returns all events | `route.test.ts` | `returns all events when no eventName filter is provided` |
| Pagination: limit param respected | `route.test.ts` | `returns only limit events when limit param is provided` |
| Pagination: offset produces different page | `route.test.ts` | `returns a different page when offset is applied` |
| Pagination: offset beyond total returns empty | `route.test.ts` | `returns an empty events array when offset exceeds total count` |
| Total count returned without filter | `route.test.ts` | `returns the correct total count without a filter` |
| Total count returned with filter | `route.test.ts` | `returns the correct total count when an eventName filter is applied` |
| Total count reflects full dataset when limit is applied | `route.test.ts` | `total count reflects full dataset even when limit is applied` |
| Properties returned as parsed objects (not raw JSON strings) | `route.test.ts` | `returns properties as a parsed object, not a raw JSON string` |
| Properties empty object when none stored | `route.test.ts` | `returns an empty object for events with no properties` |
| Default page size enforced | `route.test.ts` | `applies DEFAULT_PAGE_SIZE when no limit param is given` |
| Limit clamped to MAX_PAGE_SIZE | `route.test.ts` | `clamps limit to MAX_PAGE_SIZE when an over-limit value is requested` |
| Response shape has events array and numeric total | `route.test.ts` | `response always contains both 'events' array and numeric 'total' key` |
| Returned events have all required camelCase fields | `route.test.ts` | `returned events include all required camelCase fields` |
| Distinct event names endpoint returns empty array when no events | `names/route.test.ts` | `returns an empty names array when no events exist in the database` |
| Distinct event names sorted alphabetically | `names/route.test.ts` | `returns distinct event names sorted alphabetically` |
| Distinct event names deduplicates | `names/route.test.ts` | `deduplicates event names so each name appears only once` |
| Distinct event names response shape | `names/route.test.ts` | `response body has a 'names' key containing an array of strings` |
| Distinct event names single name | `names/route.test.ts` | `returns a single-element array when only one distinct event name exists` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- `File src/app/api/events/route.ts exports both GET and POST functions` — a unit test cannot verify the export without actually importing it (which is already tested by running the GET describe block); the explicit check that the file *exports* both is a static/build concern verified by `pnpm typecheck` and `pnpm build`.
- `HTTP check: GET /api/events returns JSON with events array and numeric total field` — requires a running Next.js server; the same contract is covered by the unit tests via direct handler invocation.
- `HTTP check: GET /api/events?eventName=Page%20Viewed returns only matching events` — requires running server; covered by unit filtering test.
- `HTTP check: GET /api/events?limit=2&offset=0 returns events array of length <= 2` — requires running server; covered by unit pagination test.
- `HTTP check: GET /api/events/names returns JSON with a names array of strings` — requires running server; covered by unit names test.
- `HTTP check: every event has resolvedUserId key (string or null)` — requires running server with seeded data; covered by unit resolvedUserId tests.
- `HTTP check: every event has properties as an object` — requires running server; covered by unit properties shape test.
