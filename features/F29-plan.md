# F29 Plan

## Acceptance criteria

- [ ] Users can save an Insights query with a name
- [ ] Users can save a Funnel configuration with a name
- [ ] Saved queries appear in a dropdown list
- [ ] Selecting a saved query restores its configuration
- [ ] Users can delete saved queries
- [ ] Saved queries persist across restarts

## Dependencies

Completed features this builds on: F1–F28 (all done). Specifically:
- F12 (Insights page / Trends Chart UI) — `src/app/insights/page.tsx`
- F19 (Funnel Analysis UI) — `src/app/funnels/page.tsx`
- F3 (Persistent Storage Schema) — `src/lib/db.ts`
- F2 (Core Data Contracts) — `src/lib/types/api.ts`, `src/lib/types/domain.ts`, `src/lib/types/index.ts`

Exact file paths that will be imported or extended:
- `src/lib/db.ts` — add `saved_queries` table to `initSchema()`
- `src/lib/types/domain.ts` — add `SavedQuery` type
- `src/lib/types/api.ts` — add saved-query API request/response contracts
- `src/lib/types/index.ts` — re-export new types
- `src/app/insights/page.tsx` — add Save/Load/Delete UI
- `src/app/funnels/page.tsx` — add Save/Load/Delete UI

## Files to create or modify

- MODIFY `src/lib/db.ts` — add `saved_queries` table (id TEXT PK, name TEXT NOT NULL, type TEXT NOT NULL, config TEXT NOT NULL, created_at TEXT NOT NULL) to `initSchema()`, add to `clearAllData()`
- MODIFY `src/lib/types/domain.ts` — add `SavedQueryType` union and `SavedQuery` interface
- MODIFY `src/lib/types/api.ts` — add `SavedQueryCreateRequest`, `SavedQueryResponse`, `SavedQueryListResponse` types
- MODIFY `src/lib/types/index.ts` — re-export new types
- CREATE `src/app/api/saved-queries/route.ts` — GET (list by type query param) and POST (create) handlers
- CREATE `src/app/api/saved-queries/[id]/route.ts` — DELETE handler
- CREATE `src/components/ui/saved-queries-dropdown.tsx` — reusable Save/Load/Delete dropdown component used by both Insights and Funnels pages
- MODIFY `src/app/insights/page.tsx` — integrate saved-queries-dropdown, add save/load/delete logic with serialization of all query state
- MODIFY `src/app/funnels/page.tsx` — integrate saved-queries-dropdown, add save/load/delete logic with serialization of funnel state
- CREATE `src/app/api/saved-queries/route.test.ts` — unit tests for the API endpoints

## Implementation order

1. **Add `saved_queries` table to `src/lib/db.ts`**
   Add a `CREATE TABLE IF NOT EXISTS saved_queries` statement inside `initSchema()` with columns: `id` (TEXT PRIMARY KEY), `name` (TEXT NOT NULL), `type` (TEXT NOT NULL — "trends" or "funnel"), `config` (TEXT NOT NULL — JSON-serialized query configuration), `created_at` (TEXT NOT NULL — ISO 8601). Add index on `type` column. Add `DELETE FROM saved_queries` to the `clearAllData()` transaction.

2. **Add types to `src/lib/types/domain.ts` and `src/lib/types/api.ts`**
   In `domain.ts`: add `SavedQueryType = "trends" | "funnel"` and `SavedQuery` interface with fields `id`, `name`, `type: SavedQueryType`, `config: Record<string, unknown>`, `createdAt`. In `api.ts`: add `SavedQueryCreateRequest` (name, type, config), `SavedQueryResponse` (single saved query), `SavedQueryListResponse` ({ queries: SavedQuery[] }). Update `index.ts` barrel to re-export all new types.

3. **Create `src/app/api/saved-queries/route.ts`**
   - `GET`: accept `?type=trends|funnel` query param, return all saved queries of that type ordered by `created_at DESC`. Return `SavedQueryListResponse`.
   - `POST`: accept `SavedQueryCreateRequest` body, validate name is non-empty and type is valid, generate a UUID id, persist to `saved_queries` table, return the created `SavedQueryResponse`.

4. **Create `src/app/api/saved-queries/[id]/route.ts`**
   - `DELETE`: look up by id, if not found return 404, otherwise delete and return `{ success: true }`.

5. **Create unit tests `src/app/api/saved-queries/route.test.ts`**
   Test: create a saved query (POST), list by type (GET), delete (DELETE), verify persistence, validate missing name returns 400, validate invalid type returns 400.

6. **Create `src/components/ui/saved-queries-dropdown.tsx`**
   A reusable client component that:
   - Accepts props: `type: SavedQueryType`, `onLoad: (config: Record<string, unknown>) => void`, `getCurrentConfig: () => Record<string, unknown>`, `eventNames: string[]` (for display context)
   - Fetches saved queries for the given type on mount
   - Shows a "Saved Queries" button that opens a dropdown/popover
   - Dropdown has: a "Save current" option (prompts for name via a small inline text input), a list of existing saved queries (click to load), and a delete icon/button on each entry
   - On save: calls POST /api/saved-queries with name + type + getCurrentConfig(), refreshes the list
   - On load: calls onLoad(query.config) to restore state in the parent page
   - On delete: calls DELETE /api/saved-queries/[id], refreshes the list

7. **Integrate into `src/app/insights/page.tsx`**
   - Import and render `SavedQueriesDropdown` with `type="trends"`
   - Implement `getCurrentConfig()` returning: `{ selectedEvent, measure, granularity, startDate, endDate, chartType, selectedProperty, breakdownBy }`
   - Implement `onLoad(config)` that restores all state variables from the config object, then triggers a data fetch

8. **Integrate into `src/app/funnels/page.tsx`**
   - Import and render `SavedQueriesDropdown` with `type="funnel"`
   - Implement `getCurrentConfig()` returning: `{ steps, startDate, endDate }`
   - Implement `onLoad(config)` that restores steps and date range from the config, then optionally auto-runs the funnel analysis

## Sprint contract

- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] Linter → exit 0 (`pnpm lint`)
- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] File `src/lib/db.ts` contains string `saved_queries`
- [ ] File `src/lib/types/domain.ts` exports `SavedQuery` and `SavedQueryType`
- [ ] File `src/lib/types/api.ts` exports `SavedQueryCreateRequest` and `SavedQueryListResponse`
- [ ] File `src/app/api/saved-queries/route.ts` exists and exports `GET` and `POST`
- [ ] File `src/app/api/saved-queries/[id]/route.ts` exists and exports `DELETE`
- [ ] File `src/components/ui/saved-queries-dropdown.tsx` exists
- [ ] HTTP check: POST `http://localhost:3000/api/saved-queries` with body `{"name":"test-q","type":"trends","config":{"selectedEvent":"Page Viewed"}}` → response contains `"id"`
- [ ] HTTP check: GET `http://localhost:3000/api/saved-queries?type=trends` → response contains `"queries"`
- [ ] HTTP check: GET `http://localhost:3000/insights` → response contains `saved` (the saved queries UI element)
- [ ] HTTP check: GET `http://localhost:3000/funnels` → response contains `saved` (the saved queries UI element)

## Risks and open questions

- **Config schema evolution:** Saved query configs are stored as opaque JSON. If future features add new fields to the Insights or Funnels query state, old saved queries will have missing fields. The load function should apply sensible defaults for any missing keys rather than crashing. This is low risk for now since fields are unlikely to change soon, but the implementation should use spread-with-defaults when restoring.
- **No name uniqueness constraint:** The spec does not mention unique names. Two saved queries can share the same name. This matches the spec ("save with a name") without adding unnecessary complexity.
