# F29 Tests Sprint 3 — 2026-04-14

## Test files written

- `tests/unit/f29-component-detail.test.ts` — SavedQueriesDropdown "use client" directive, POST-on-save, name input, list refresh; DELETE handler async params (Next.js 15); Insights/Funnels page onLoad defensive spread pattern
- `tests/unit/f29-api-config-edge-cases.test.ts` — POST with missing/null/non-object config; boolean, numeric (integer/float/zero), and mixed-type config roundtrip through POST → GET

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| SavedQueriesDropdown has `"use client"` directive | `f29-component-detail.test.ts` | `has "use client" directive at the top` |
| SavedQueriesDropdown calls POST when saving | `f29-component-detail.test.ts` | `calls POST when persisting a new saved query` |
| SavedQueriesDropdown has a name text input | `f29-component-detail.test.ts` | `renders a text input element for the query name` |
| SavedQueriesDropdown refreshes list after save | `f29-component-detail.test.ts` | `refreshes the saved-query list after a successful save` |
| SavedQueriesDropdown refreshes list after delete | `f29-component-detail.test.ts` | `refreshes the saved-query list after a successful delete` |
| DELETE [id]/route.ts uses Next.js 15 `await params` | `f29-component-detail.test.ts` | `uses Promise-based params (Next.js 15 convention)` |
| DELETE handler extracts `id` from params | `f29-component-detail.test.ts` | `extracts the id field from params` |
| DELETE handler exports `DELETE` function | `f29-component-detail.test.ts` | `exports a DELETE function` |
| Insights page onLoad uses spread-with-defaults | `f29-component-detail.test.ts` | `onLoad uses spread syntax to merge config over defaults` |
| Insights page onLoad restores measure + granularity | `f29-component-detail.test.ts` | `onLoad restores all key Insights state fields` |
| Insights page onLoad handles chartType defensively | `f29-component-detail.test.ts` | `onLoad restores chartType or handles it defensively` |
| Funnels page onLoad uses spread-with-defaults | `f29-component-detail.test.ts` | `onLoad uses spread syntax or defaults to safely restore funnel config` |
| Funnels page onLoad restores steps | `f29-component-detail.test.ts` | `onLoad restores the steps array from saved config` |
| Funnels page onLoad restores date range | `f29-component-detail.test.ts` | `onLoad restores date range fields` |
| POST with missing config → no 5xx crash | `f29-api-config-edge-cases.test.ts` | `returns an error when config field is completely absent` |
| POST with null config → no 5xx crash | `f29-api-config-edge-cases.test.ts` | `returns an error when config is null` |
| POST with string config → no 5xx crash | `f29-api-config-edge-cases.test.ts` | `returns an error when config is a string instead of an object` |
| Boolean `true` roundtrips as boolean | `f29-api-config-edge-cases.test.ts` | `boolean true in config survives POST → GET roundtrip` |
| Boolean `false` preserved (not coerced) | `f29-api-config-edge-cases.test.ts` | `boolean false is preserved (not coerced to 0 or 'false')` |
| Integer config values survive roundtrip | `f29-api-config-edge-cases.test.ts` | `integer config values survive POST → GET roundtrip` |
| Float config values survive roundtrip | `f29-api-config-edge-cases.test.ts` | `float config values survive POST → GET roundtrip without precision loss` |
| Zero preserved as numeric zero | `f29-api-config-edge-cases.test.ts` | `zero is preserved as a numeric zero (not falsy-coerced)` |
| Mixed string/number/boolean config roundtrip | `f29-api-config-edge-cases.test.ts` | `config with mixed string / number / boolean values all survive roundtrip` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **`pnpm test` → 0 failures** — all unit tests fail until the generator implements the production code; passes only after full implementation.
- **`pnpm lint` → exit 0** — static analysis; not a unit test.
- **`pnpm typecheck` → exit 0** — TypeScript compile-time check; not a unit test.
- **`pnpm build` → exit 0** — requires Next.js compilation; not a unit test.
- **`HTTP check: POST http://localhost:3000/api/saved-queries → response contains "id"`** — requires a running server.
- **`HTTP check: GET http://localhost:3000/api/saved-queries?type=trends → response contains "queries"`** — requires a running server.
- **`HTTP check: GET http://localhost:3000/insights → response contains "saved"`** — source-code proxies exist in `f29-ui-structure.test.ts` (Sprint 2); the literal HTTP check requires `next start`.
- **`HTTP check: GET http://localhost:3000/funnels → response contains "saved"`** — same reason.
- **SavedQueriesDropdown runtime interaction (inline name prompt, open/close, list render)** — the save-name prompt, dropdown open/close toggle, and per-entry delete buttons are React client-side interactions requiring a DOM environment (jsdom or browser). The source-code checks in `f29-component-detail.test.ts` verify they are wired up; runtime behaviour is left to e2e.

## Notes for the generator

- `"use client"` must be the **first line** of `src/components/ui/saved-queries-dropdown.tsx` (before imports). Next.js silently ignores the directive if it appears after any non-comment code.
- The DELETE handler in `src/app/api/saved-queries/[id]/route.ts` must use `const { id } = await params;` — matching the Next.js 15 convention already used in `src/app/api/users/[userId]/route.ts`. Using `params.id` without `await` will throw a runtime error in Next.js 15.
- `onLoad` in both Insights and Funnels pages should use `const restored = { ...defaultConfig, ...config }` to defensively fill missing keys. This prevents crashes when users load queries saved before new UI fields were added (e.g. `chartType` in Insights).
- Config is stored as a JSON string in SQLite (`TEXT NOT NULL`). The GET handler must parse it with `JSON.parse()` before returning; the POST handler must serialise it with `JSON.stringify()` before inserting. The edge-case tests verify that the JSON round-trip preserves boolean and numeric types correctly — these are naturally preserved by standard `JSON.stringify`/`JSON.parse` and should require no special handling.
- The missing-config tests (`f29-api-config-edge-cases.test.ts`) assert `res.status < 500`. The generator may choose to: (a) return 400 when config is absent/non-object, or (b) default to `{}`. Either is acceptable as long as the handler does not crash with a 5xx.
