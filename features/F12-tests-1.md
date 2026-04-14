# F12 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/events/names/route.test.ts` — pre-existing file written during F11 sprint; covers all unit-testable sprint contract criteria for GET /api/events/names (empty DB, alphabetical ordering, deduplication, response shape, single-element array). No new tests were added — the existing 5 tests are complete and sufficient.

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Empty DB returns `[]` | `src/app/api/events/names/route.test.ts` | `returns an empty names array when no events exist in the database` |
| Distinct names returned (deduplication) | `src/app/api/events/names/route.test.ts` | `deduplicates event names so each name appears only once` |
| Names sorted alphabetically | `src/app/api/events/names/route.test.ts` | `returns distinct event names sorted alphabetically` |
| Response shape: `names` key is an array of strings | `src/app/api/events/names/route.test.ts` | `response body has a 'names' key containing an array of strings` |
| Single distinct name → single-element array | `src/app/api/events/names/route.test.ts` | `returns a single-element array when only one distinct event name exists` |
| File `src/app/api/events/names/route.test.ts` has ≥ 2 test cases | `src/app/api/events/names/route.test.ts` | (5 tests present) |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- `HTTP check: GET http://localhost:3000/api/events/names returns JSON with a names key containing an array` — requires a running Next.js server; the contract is covered at unit level by direct handler invocation in test 4 (`response body has a 'names' key containing an array of strings`).
- `HTTP check: every element in names is a string` — requires running server; covered at unit level by test 4 which asserts `typeof element === "string"`.
- `HTTP check: the names array is sorted alphabetically (each element <= the next)` — requires running server; covered at unit level by test 2 which asserts exact alphabetical order.
- `pnpm test passes with 0 failures` — full test suite execution; not a unit test concern.
- `pnpm lint exits 0` — static analysis; not a unit test concern.
- `pnpm typecheck exits 0` — TypeScript compilation; not a unit test concern.
- `pnpm build exits 0` — build verification; not a unit test concern.
- `File src/app/api/events/names/route.ts exists and exports a GET function` — existence check; verified by the unit tests importing `{ GET }` from `./route` (import would fail if the export were absent).
