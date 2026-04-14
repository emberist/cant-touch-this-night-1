# F29 Tests Sprint 2 — 2026-04-14

## Test files written

- `tests/unit/f29-saved-queries-persistence.test.ts` — Persistence across DB close/reopen: single query, multiple queries, complex JSON config, funnel steps array, co-existence with events/identity_mappings
- `tests/unit/f29-saved-queries-extended.test.ts` — API gaps not covered by Sprint 1: POST response completeness (all fields beyond `id`), GET without type filter, complex config roundtrip (arrays, nested objects), no name uniqueness constraint
- `tests/unit/f29-ui-structure.test.ts` — Source-code structural analysis: SavedQueriesDropdown file exists and has required props, Insights page imports and renders the component with `type="trends"`, Funnels page imports and renders the component with `type="funnel"`

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Saved queries persist across restarts | `f29-saved-queries-persistence.test.ts` | "a saved query inserted before close is still present after reopen" |
| Multiple saved queries persist across restarts | `f29-saved-queries-persistence.test.ts` | "multiple saved queries of different types all persist across close/reopen" |
| Config JSON survives close/reopen | `f29-saved-queries-persistence.test.ts` | "complex trends config JSON survives close/reopen without corruption" |
| Funnel steps array survives close/reopen | `f29-saved-queries-persistence.test.ts` | "funnel config with steps array survives close/reopen intact" |
| POST response includes name, type, config, createdAt (not just id) | `f29-saved-queries-extended.test.ts` | "POST response includes id, name, type, config, and createdAt fields" |
| POST response config matches submitted config object | `f29-saved-queries-extended.test.ts` | "POST response config matches the submitted config object" |
| POST response createdAt is valid ISO 8601 | `f29-saved-queries-extended.test.ts` | "POST response createdAt is a valid ISO 8601 string" |
| GET without type filter returns valid shape | `f29-saved-queries-extended.test.ts` | "returns all queries when no type filter is provided" |
| Complex config (array) roundtrips through POST→GET | `f29-saved-queries-extended.test.ts` | "POST then GET returns config with nested array intact" |
| Complex Insights config roundtrips through POST→GET | `f29-saved-queries-extended.test.ts` | "POST then GET returns config with all Insights query fields intact" |
| Empty config roundtrips as object (not string) | `f29-saved-queries-extended.test.ts` | "empty config object roundtrips as an empty object (not null or string)" |
| No name uniqueness — two same-name queries accepted | `f29-saved-queries-extended.test.ts` | "two saved queries with the same name are both accepted" |
| GET returns both duplicate-named queries | `f29-saved-queries-extended.test.ts` | "GET returns both duplicate-named queries" |
| `src/components/ui/saved-queries-dropdown.tsx` exists | `f29-ui-structure.test.ts` | "src/components/ui/saved-queries-dropdown.tsx exists on disk" |
| SavedQueriesDropdown exports default | `f29-ui-structure.test.ts` | "exports a default function (React component)" |
| SavedQueriesDropdown accepts type, onLoad, getCurrentConfig props | `f29-ui-structure.test.ts` | "accepts a 'type' prop typed as SavedQueryType", "accepts an 'onLoad' prop", "accepts a 'getCurrentConfig' prop" |
| SavedQueriesDropdown fetches from /api/saved-queries | `f29-ui-structure.test.ts` | "fetches saved queries from /api/saved-queries" |
| SavedQueriesDropdown renders "Saved" button | `f29-ui-structure.test.ts` | "contains 'Saved' text (the button/label shown to the user)" |
| HTTP check: GET /insights → contains "saved" | `f29-ui-structure.test.ts` | "contains 'saved' text (verifies the sprint contract HTTP check)" (Insights suite) |
| HTTP check: GET /funnels → contains "saved" | `f29-ui-structure.test.ts` | "contains 'saved' text (verifies the sprint contract HTTP check)" (Funnels suite) |
| Insights page renders `<SavedQueriesDropdown type="trends">` | `f29-ui-structure.test.ts` | "renders <SavedQueriesDropdown in JSX", "passes type='trends' to SavedQueriesDropdown" |
| Insights page implements getCurrentConfig with query state fields | `f29-ui-structure.test.ts` | "implements getCurrentConfig returning the Insights query state" |
| Insights page implements onLoad | `f29-ui-structure.test.ts` | "implements onLoad to restore all query state from a saved config" |
| Funnels page renders `<SavedQueriesDropdown type="funnel">` | `f29-ui-structure.test.ts` | "renders <SavedQueriesDropdown in JSX", "passes type='funnel' to SavedQueriesDropdown" |
| Funnels page implements getCurrentConfig with steps | `f29-ui-structure.test.ts` | "implements getCurrentConfig returning steps and date range" |
| Funnels page implements onLoad | `f29-ui-structure.test.ts` | "implements onLoad to restore funnel steps and date range" |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`pnpm test` → 0 failures** — all unit tests fail until the generator implements the production code; passes only after full implementation.
- **`pnpm lint` → exit 0** — static analysis; not a unit test.
- **`pnpm typecheck` → exit 0** — TypeScript compile-time check; not a unit test.
- **`pnpm build` → exit 0** — requires Next.js compilation; not a unit test.
- **`HTTP check: GET /insights → contains "saved"`** — the source-code analysis in `f29-ui-structure.test.ts` is the strongest proxy for this without a running server; the literal HTTP check requires `next start`.
- **`HTTP check: GET /funnels → contains "saved"`** — same reason.
- **SavedQueriesDropdown fetch + state behavior** — the `onMount` fetch, the inline save-name prompt, and the load/delete callbacks are React client-side interactions; they require a DOM environment (jsdom or browser) to test behaviourally. The source-code checks in `f29-ui-structure.test.ts` verify they are wired up; runtime behaviour is left to e2e.

## Notes for the generator

- `getCurrentConfig` on the Insights page must capture **all** current UI state: `{ selectedEvent, measure, granularity, startDate, endDate, chartType, selectedProperty, breakdownBy }`. The persistence tests verify this shape roundtrips through JSON cleanly.
- `onLoad(config)` on both pages must use spread-with-defaults to handle missing keys from older saved queries (e.g. `const restored = { ...defaultInsightsConfig, ...config }`). This prevents crashes when users load a query saved before a new field was added.
- The `type="trends"` / `type="funnel"` prop passed to `SavedQueriesDropdown` is used to filter the GET request (`/api/saved-queries?type=trends`) and to tag POST requests. The `f29-ui-structure.test.ts` tests check for this exact string in the JSX.
- The GET without `?type` filter test (`f29-saved-queries-extended.test.ts`) is intentionally lenient — it only asserts the response shape is `{ queries: [...] }`. The generator may choose to return all queries or require a type param; either approach satisfies the test.
