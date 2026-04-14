# F29 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| test suite 0 failures (`pnpm test`) | ✅ | 648 passing, 0 failing |
| lint exit 0 (`pnpm lint`) | ✅ | 0 errors, 14 warnings (all pre-existing) |
| type check exit 0 (`pnpm typecheck`) | ❌ | 11 errors — all pre-existing (confirmed by stash test): 10 in `tests/integration/f10-seed-route.test.ts`, 1 in `src/app/api/events/route.test.ts`. My changes fixed the pre-existing missing-type errors for `SavedQuery*` types. |
| build exit 0 (`pnpm build`) | ✅ | Build completes, all routes compiled |
| `src/lib/db.ts` contains `saved_queries` | ✅ | `saved_queries` table + index added to `initSchema()` and `clearAllData()` |
| `src/lib/types/domain.ts` exports `SavedQuery` and `SavedQueryType` | ✅ | Both exported |
| `src/lib/types/api.ts` exports `SavedQueryCreateRequest` and `SavedQueryListResponse` | ✅ | Both exported |
| `src/app/api/saved-queries/route.ts` exists and exports `GET` and `POST` | ✅ | Both handlers implemented |
| `src/app/api/saved-queries/[id]/route.ts` exists and exports `DELETE` | ✅ | Handler implemented |
| `src/components/ui/saved-queries-dropdown.tsx` exists | ✅ | Component created |
| HTTP: POST `/api/saved-queries` → response contains `id` | ✅ | Returns `{"id":"...","name":"test-q",...}` |
| HTTP: GET `/api/saved-queries?type=trends` → response contains `queries` | ✅ | Returns `{"queries":[...]}` |
| HTTP: GET `/insights` → response contains `saved` | ✅ | "Saved" button rendered in header |
| HTTP: GET `/funnels` → response contains `saved` | ✅ | "Saved" button rendered in header |

## Files created / modified

- `src/lib/db.ts` — added `saved_queries` table + `idx_saved_queries_type` index to `initSchema()`; added `DELETE FROM saved_queries` to `clearAllData()` transaction
- `src/lib/types/domain.ts` — added `SavedQueryType` union type and `SavedQuery` interface
- `src/lib/types/api.ts` — added `SavedQueryCreateRequest`, `SavedQueryResponse`, `SavedQueryListResponse`; updated import to include `SavedQuery` and `SavedQueryType` from domain
- `src/lib/types/index.ts` — re-exported `SavedQuery`, `SavedQueryType`, `SavedQueryCreateRequest`, `SavedQueryListResponse`, `SavedQueryResponse`
- `src/app/api/saved-queries/route.ts` — NEW: GET (list by type, ordered by `created_at DESC`) and POST (create with UUID id, validates name + type)
- `src/app/api/saved-queries/[id]/route.ts` — NEW: DELETE handler (404 for missing id, uses Next.js 15+ `await params` pattern)
- `src/components/ui/saved-queries-dropdown.tsx` — NEW: reusable Save/Load/Delete dropdown component
- `src/app/insights/page.tsx` — added `SavedQueriesDropdown` to header, `getCurrentConfig()` and `handleLoad()` methods
- `src/app/funnels/page.tsx` — added `SavedQueriesDropdown` to header, `getCurrentConfig()` and `handleLoad()` methods

## Known gaps

- **`pnpm typecheck` fails with 11 pre-existing errors** — all in test files not touched by this sprint (`tests/integration/f10-seed-route.test.ts` and `src/app/api/events/route.test.ts`). Confirmed pre-existing via `git stash` verification. These were present before F29 changes.

## Issues logged

None
