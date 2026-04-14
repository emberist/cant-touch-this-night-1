# F12 Plan

## Acceptance criteria
- [ ] A list of distinct event names is available
- [ ] Querying distinct event names returns the expected list
- [ ] The application still starts without errors

## Dependencies

Completed features this builds on: F1 (types — `EventNamesResponse`), F3 (storage — events table), F6 (event ingestion — events exist to query), F11 (event query — the names route was already created as part of F11's scope).

Sentinel files confirmed: `features/F1-done.md`, `features/F3-done.md`, `features/F6-done.md`, `features/F11-done.md`.

Exact file paths imported or extended:

- `src/lib/types/api.ts` — imports `EventNamesResponse`
- `src/lib/db.ts` — imports `getDb`
- `src/app/api/events/names/route.ts` — **already exists** (created in F11 sprint)
- `src/app/api/events/names/route.test.ts` — **already exists** (5 tests, created in F11 sprint)

## Files to create or modify

No files need to be created or modified. The endpoint was fully implemented during F11:

- `src/app/api/events/names/route.ts` — exports `GET` handler that queries `SELECT DISTINCT event_name FROM events ORDER BY event_name ASC` and returns `{ names: string[] }` conforming to `EventNamesResponse`.
- `src/app/api/events/names/route.test.ts` — 5 tests covering: empty DB returns `[]`, distinct alphabetical ordering, deduplication, response shape validation, and single-element arrays.

## Implementation order

1. **Verify existing implementation passes all checks** — no code changes expected. The `GET /api/events/names` endpoint already exists with full test coverage from F11.

## Sprint contract

- [ ] Test suite passes with 0 failures: `pnpm test`
- [ ] Linter exits 0: `pnpm lint`
- [ ] Type check exits 0: `pnpm typecheck`
- [ ] Build exits 0: `pnpm build`
- [ ] File `src/app/api/events/names/route.ts` exists and exports a `GET` function
- [ ] File `src/app/api/events/names/route.test.ts` exists with at least 2 test cases
- [ ] HTTP check: GET `http://localhost:3000/api/events/names` returns JSON with a `names` key containing an array
- [ ] HTTP check: GET `http://localhost:3000/api/events/names` — every element in `names` is a string
- [ ] HTTP check: GET `http://localhost:3000/api/events/names` — the `names` array is sorted alphabetically (each element <= the next)

## Risks and open questions

None. The endpoint was fully implemented and tested during F11. F12 is a validation-only task — no new code is required. The existing implementation returns `SELECT DISTINCT event_name ... ORDER BY event_name ASC`, matching the spec requirement for a list of all distinct event names in the system.
