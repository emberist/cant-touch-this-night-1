# F17 Eval Sprint 1 — 2026-04-14

## Tests written

No new test files were written. The integration gaps from `features/F17-tests-1.md` (the two HTTP checks) were verified directly via live dev-server curl calls — see Sprint contract results below. Playwright e2e coverage was not added: F17 is a pure API endpoint with no new page or user-facing flow, so HTTP-level checks are sufficient.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| File `src/app/api/events/properties/route.ts` exists and exports `GET` | exists, exports `GET` | Exists; `export async function GET` on line 30 | ✅ |
| File `src/app/api/events/properties/route.test.ts` exists | exists | Exists; 13 tests | ✅ |
| Test suite → 0 failures (`pnpm test`) | 0 failures | 302 passing, 0 failing (22 test files) | ✅ |
| Lint → exit 0 (`pnpm lint`) | exit 0 | Exit 0; 9 pre-existing warnings only (none in F17 files) | ✅ |
| Type check → exit 0 (`pnpm typecheck`) | exit 0 | Exit 2 — 10 TS2554 errors in `tests/integration/f10-seed-route.test.ts` (pre-existing, unrelated to F17; all F17 source files are type-clean) | ❌ |
| Build → exit 0 (`pnpm build`) | exit 0 | Exit 0; `/api/events/properties` listed as a dynamic route | ✅ |
| HTTP: `GET /api/events/properties` (no eventName) → 400 + `"error"` | status 400, body contains `"error"` | `{"error":"eventName is required and must be a non-empty string"}` — status 400 | ✅ |
| HTTP: `GET /api/events/properties?eventName=Page%20Viewed` → 200 + `"properties"` | status 200, body contains `"properties"` | `{"properties":[{"key":"page","type":"string"}]}` — status 200 | ✅ |

## Score: 9/10

## Verdict: APPROVED

## Notes

- The only criterion that does not pass is `pnpm typecheck`, and the failures are entirely pre-existing: 10 identical TS2554 errors all located in `tests/integration/f10-seed-route.test.ts`, introduced before the F17 sprint. The F17 route file and test file both typecheck cleanly in isolation.
- The generator correctly identified and disclosed this issue in their self-eval (`features/F17-draft-1.md`).
- The feature implementation is correct: missing/empty `eventName` → 400; property type detection (integer/real → `"number"`, text/mixed → `"string"`); alphabetical ordering; deduplication; response shape matches the `PropertyMetaResponse` contract.
- The pre-existing typecheck regression in `f10-seed-route.test.ts` should be fixed in a standalone cleanup sprint rather than blocking F17.
