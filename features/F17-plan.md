# F17 Plan

## Acceptance criteria

- [ ] A property metadata endpoint returns property keys with their detected types
- [ ] Numeric properties are correctly detected as "number"
- [ ] String properties are correctly detected as "string"
- [ ] Missing eventName parameter returns an error
- [ ] Empty eventName parameter returns an error
- [ ] Response shape: top-level `properties` array with `{ key, type }` objects
- [ ] Returns empty properties array when events have no properties
- [ ] Returns empty properties array when no events exist for the given eventName
- [ ] Only returns properties for the specified event name (isolation)
- [ ] Properties are sorted alphabetically by key
- [ ] Distinct property keys (no duplicates) across multiple events
- [ ] Mixed-type property (some string, some number values) classified as "string"

## Dependencies

F16 (numeric aggregation on trends API) already implemented this endpoint during its sprint. The route and test files both exist.

Completed features this builds on:
- F3 — SQLite storage schema (`src/lib/db.ts`)
- F6 — POST /api/events ingestion endpoint (`src/app/api/events/route.ts`)
- F1 — Data contracts (`src/lib/types/api.ts` — `PropertyMeta`, `PropertyMetaResponse`, `ApiErrorResponse`)

Exact file paths that are imported or extended:
- `src/lib/db.ts` — `getDb()`
- `src/lib/types/api.ts` — `ApiErrorResponse`, `PropertyMeta`, `PropertyMetaResponse`

## Files to create or modify

- EXISTS `src/app/api/events/properties/route.ts` — the GET handler (created during F16 sprint)
- EXISTS `src/app/api/events/properties/route.test.ts` — 13 unit tests (created during F16 sprint)

No new files need to be created. The implementation is already complete. The developer agent should verify that the existing files satisfy all acceptance criteria and the sprint contract below.

If any gap is found (e.g., an edge case not covered), modify the existing route or test file — do not create new files.

## Implementation order

1. Read `src/app/api/events/properties/route.ts` and verify it handles: missing/empty `eventName` → 400, property key extraction via `json_each`, type detection via `typeof()` on `json_extract` values, alphabetical sorting, and correct response shape `{ properties: PropertyMeta[] }`.
2. Read `src/app/api/events/properties/route.test.ts` and verify all 12 acceptance criteria above are covered by at least one test assertion.
3. Run `pnpm test` — all tests must pass with 0 failures.
4. Run `pnpm lint` — must exit 0.
5. Run `pnpm typecheck` — must exit 0.
6. Run `pnpm build` — must exit 0.

## Sprint contract

- [ ] File `src/app/api/events/properties/route.ts` exists and exports `GET`
- [ ] File `src/app/api/events/properties/route.test.ts` exists
- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] Lint → exit 0 (`pnpm lint`)
- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] HTTP check: GET `http://localhost:3000/api/events/properties` (no eventName) → response status 400, body contains `"error"`
- [ ] HTTP check: GET `http://localhost:3000/api/events/properties?eventName=Page%20Viewed` → response status 200, body contains `"properties"`

## Risks and open questions

None. The implementation was completed during the F16 sprint. All 13 unit tests pass. The only risk is if the dev server port differs from 3000 — the evaluator should check the actual port from the `pnpm dev` output.
