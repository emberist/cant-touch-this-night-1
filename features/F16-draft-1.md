# F16 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --------------------------------- | ------- | --------------------------------------------------------- |
| test suite 0 failures | ✅ | 296 passing, 0 failing (21 test files) |
| lint exit 0 | ✅ | 0 errors, 10 pre-existing warnings |
| typecheck exit 0 | ❌ | 10 pre-existing errors in `tests/integration/f10-seed-route.test.ts` — confirmed pre-existing (same errors on stashed baseline) |
| build exit 0 | ✅ | Compiled successfully |
| `src/app/api/events/properties/route.ts` exists and exports `GET` | ✅ | Created |
| `src/app/api/events/properties/route.test.ts` exists | ✅ | Pre-written by test-writer, 13/13 pass |
| `src/app/api/trends/route.f16.test.ts` exists | ✅ | Pre-written by test-writer (renamed per naming note), 18/18 pass |
| HTTP: `GET /api/events/properties?eventName=Page%20Viewed` → JSON with `properties` array | ✅ | `{"properties":[{"key":"page","type":"string"}]}` |
| HTTP: `GET /api/events/properties` (no eventName) → 400 with `error` | ✅ | 400 |
| HTTP: `GET /api/trends?eventName=Purchase%20Completed&measure=sum&property=amount` → `series[0].data` with `date`/`value` | ✅ | Returns `{"series":[{"name":"Purchase Completed","data":[{"date":"...","value":...},...]}]}` |
| HTTP: `GET /api/trends?eventName=Purchase%20Completed&measure=sum` (no property) → 400 | ✅ | 400 |
| HTTP: `GET /api/trends?eventName=Page%20Viewed&measure=total_events` → 200 (regression) | ✅ | 200 |
| HTTP: `GET /api/trends?eventName=Page%20Viewed&measure=unique_users` → 200 (regression) | ✅ | 200 |

## Files created / modified

- `src/app/api/events/properties/route.ts` — new GET handler returning `PropertyMetaResponse`; uses `json_each()` to extract distinct keys, then `typeof(json_extract(...))` to classify each key as `"number"` (all non-null values are integer/real) or `"string"` (any non-numeric value). Sorted alphabetically.
- `src/app/api/trends/route.ts` — removed the F14-era rejection of sum/average/min/max measures; added `property` param parsing; added numeric aggregation branch using `SUM/AVG/MIN/MAX(CAST(json_extract(...) AS REAL))` with `typeof()` filter to exclude non-numeric values; average values rounded to 2 decimal places; gap-filling with 0 applies same as other measures.

## Known gaps

- **typecheck**: 10 pre-existing TypeScript errors in `tests/integration/f10-seed-route.test.ts` (calls to `getDb()` with 1 argument where the function expects 0 arguments). These errors existed on the baseline commit before any F16 changes — confirmed by stashing changes and running `pnpm typecheck`.

## Issues logged

None
