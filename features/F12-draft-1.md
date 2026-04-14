# F12 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| Test suite 0 failures: `pnpm test` | ✅ | 185 passing, 0 failing (13 test files) |
| Linter exits 0: `pnpm lint` | ✅ | 7 pre-existing warnings, no errors; exit 0 |
| Type check exits 0: `pnpm typecheck` | ❌ | 9 pre-existing TS errors in `tests/integration/f10-seed-route.test.ts` (unrelated to F12); exit 2 |
| Build exits 0: `pnpm build` | ✅ | Next.js 16.2.3 build succeeded; exit 0 |
| File `src/app/api/events/names/route.ts` exists and exports `GET` | ✅ | File present; exports `async function GET` |
| File `src/app/api/events/names/route.test.ts` exists with ≥ 2 test cases | ✅ | 5 test cases present |
| HTTP: GET `/api/events/names` returns JSON with a `names` key array | ✅ | Response: `{"names":["Button Clicked","Feature Used","Page Viewed","Purchase Completed","Signup Completed","Signup Started"]}` |
| HTTP: every element in `names` is a string | ✅ | All 6 elements are strings |
| HTTP: `names` array is sorted alphabetically | ✅ | Confirmed: Button Clicked < Feature Used < Page Viewed < ... |

## Files created / modified

None. The endpoint was fully implemented during F11 as documented in the plan. This sprint was validation-only.

- `src/app/api/events/names/route.ts` — pre-existing; unchanged
- `src/app/api/events/names/route.test.ts` — pre-existing; unchanged

## Known gaps

- `pnpm typecheck` exits with code 2 due to 9 pre-existing type errors in `tests/integration/f10-seed-route.test.ts` (lines 123–167: `Expected 0 arguments, but got 1`). These errors existed before F12 and are not related to this feature. The Next.js production build (`pnpm build`) runs its own TypeScript check and exits 0.

## Issues logged

None.
