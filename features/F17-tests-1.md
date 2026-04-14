# F17 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/events/properties/route.test.ts` — all acceptance criteria (file existed from F16 sprint; no new tests needed — full coverage already present)

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Missing `eventName` param → 400 with `error` field | `route.test.ts` | `returns 400 when eventName query param is missing` |
| Empty `eventName` param → 400 with `error` field | `route.test.ts` | `returns 400 when eventName is an empty string` |
| Response shape: top-level `properties` array with `{ key, type }` objects | `route.test.ts` | `returns 200 with a top-level 'properties' array` |
| Each entry has `key` (string) and `type` (`"string"` \| `"number"`) | `route.test.ts` | `each property entry has both 'key' and 'type' fields` |
| Empty properties array when events have no properties | `route.test.ts` | `returns empty properties array when events have no properties` |
| Empty properties array when no events exist for the given `eventName` | `route.test.ts` | `returns empty properties array when no events exist for the given eventName` |
| String properties classified as `"string"` | `route.test.ts` | `classifies a string property as 'string'` |
| Integer numeric properties classified as `"number"` | `route.test.ts` | `classifies an integer numeric property as 'number'` |
| Float numeric properties classified as `"number"` | `route.test.ts` | `classifies a float numeric property as 'number'` |
| Mixed-type property (some string, some number) classified as `"string"` | `route.test.ts` | `classifies a mixed-type property (some string, some number values) as 'string'` |
| Only returns properties for the specified event name (isolation) | `route.test.ts` | `returns only properties belonging to the specified event name` |
| Properties sorted alphabetically by key | `route.test.ts` | `returns properties sorted alphabetically by key` |
| Distinct property keys — no duplicates across multiple events | `route.test.ts` | `returns distinct property keys (no duplicates) across multiple events` |

## Notes on existing test file

`src/app/api/events/properties/route.test.ts` was authored during the F16 sprint and already covers every F17 acceptance criterion. No new test cases were added. The file uses the same DB isolation pattern as all other route tests: `vi.mock("@/lib/db")` + fresh `better-sqlite3` temp DB per test, torn down in `afterEach`.

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **Sprint contract HTTP check — missing `eventName` → 400:** `GET http://localhost:3000/api/events/properties` (no query param) must return status 400 and a body containing `"error"`. The unit test covers the handler logic directly; a live HTTP check verifies Next.js routing and middleware are wired correctly.
- **Sprint contract HTTP check — valid `eventName` → 200:** `GET http://localhost:3000/api/events/properties?eventName=Page%20Viewed` must return status 200 and a body containing `"properties"`. Same rationale — confirms the route is registered at the correct URL in the running server.
