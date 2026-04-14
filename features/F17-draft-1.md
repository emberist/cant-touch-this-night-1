# F17 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion                                                          | Result | Notes                                          |
| ------------------------------------------------------------------ | ------ | ---------------------------------------------- |
| File `src/app/api/events/properties/route.ts` exists, exports GET | ✅     |                                                |
| File `src/app/api/events/properties/route.test.ts` exists         | ✅     |                                                |
| Test suite → 0 failures (`pnpm test`)                             | ✅     | 302 passing, 0 failing (22 test files)         |
| Lint → exit 0 (`pnpm lint`)                                       | ✅     | 9 warnings (pre-existing, all in other files)  |
| Type check → exit 0 (`pnpm typecheck`)                            | ❌     | Pre-existing failures in `tests/integration/f10-seed-route.test.ts` (TS2554 — unrelated to F17) |
| Build → exit 0 (`pnpm build`)                                     | ✅     | `/api/events/properties` route registered      |
| HTTP check: no `eventName` → 400 + `"error"`                      | ✅     | `{"error":"eventName is required and must be a non-empty string"}` |
| HTTP check: `?eventName=Page%20Viewed` → 200 + `"properties"`     | ✅     | `{"properties":[{"key":"page","type":"string"}]}` |

## Files created / modified

- `src/app/api/events/properties/route.ts` — removed unused `TypeRow` type alias (line 25); no logic changes

## Known gaps

- `pnpm typecheck` exits non-zero due to pre-existing errors in `tests/integration/f10-seed-route.test.ts` (TS2554: Expected 0 arguments, but got 1). These errors are unrelated to F17 and were present before this sprint. All F17 source files typecheck cleanly.

## Issues logged

None
