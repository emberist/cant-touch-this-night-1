# F12 Eval Sprint 1 — 2026-04-14

## Tests written

No new tests added. All integration gaps from `F12-tests-1.md` were verified directly via HTTP against the running dev server (see Sprint contract results below). The unit tests from F11 are complete and sufficient. Playwright is installed in the project, but F12 introduces no new page or user-facing UI flow — e2e coverage is not warranted.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| Test suite 0 failures: `pnpm test` | 0 failures | 185 passed, 0 failed (13 files) | ✅ |
| Linter exits 0: `pnpm lint` | exit 0 | exit 0 (7 pre-existing warnings, no errors) | ✅ |
| Type check exits 0: `pnpm typecheck` | exit 0 | exit 1 (9 pre-existing TS errors in `tests/integration/f10-seed-route.test.ts`, unrelated to F12) | ❌ |
| Build exits 0: `pnpm build` | exit 0 | exit 0 | ✅ |
| File `src/app/api/events/names/route.ts` exists and exports `GET` | file + `GET` export | confirmed — `export async function GET` at line 4 | ✅ |
| File `src/app/api/events/names/route.test.ts` exists with ≥ 2 test cases | ≥ 2 | 5 test cases present | ✅ |
| HTTP: GET `/api/events/names` returns JSON with a `names` key containing an array | `{ names: [...] }` | `{"names":["Button Clicked","Feature Used","Page Viewed","Purchase Completed","Signup Completed","Signup Started"]}` | ✅ |
| HTTP: every element in `names` is a string | all strings | confirmed via Python type check | ✅ |
| HTTP: `names` array is sorted alphabetically | each element ≤ next | confirmed — Button Clicked < Feature Used < Page Viewed < Purchase Completed < Signup Completed < Signup Started | ✅ |

## Score: 9/10

## Verdict: APPROVED

## Notes

- The `pnpm typecheck` failure is pre-existing: 9 type errors in `tests/integration/f10-seed-route.test.ts` (`Expected 0 arguments, but got 1` at lines 112–167). These predate F12 and are unrelated to the names endpoint. The `pnpm build` command runs its own TypeScript validation and exits 0, confirming production code is type-correct.
- The linter reports 7 pre-existing warnings across `src/lib/seed.ts` and test files (`Math.pow`, non-null assertions, `Object.prototype.hasOwnProperty`). None are in F12 files. All are style/fixable warnings, not errors.
- F12 was purely a validation sprint — the endpoint was fully implemented in F11. Zero new files were created or modified. All sprint contract criteria pass except the pre-existing typecheck issue.
- The one-point deduction reflects the persistent typecheck regression (`tests/integration/f10-seed-route.test.ts`) that no sprint has addressed. It does not block shipping F12 but should be resolved before adding more integration tests.
