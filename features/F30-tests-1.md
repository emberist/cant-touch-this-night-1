# F30 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/components/ui/autocomplete-dropdown.test.tsx` — module contract, initial render, placeholder, selected value display, keyboard navigation (source), filtering (source), allowEmpty (source), onChange (source), click-outside (source), props contract (source)
- `src/app/events/page.f30.test.tsx` — events page imports AutocompleteDropdown, no raw `<select>` remains, allowEmpty wired
- `src/app/insights/page.f30.test.tsx` — insights page imports AutocompleteDropdown, no raw `<select>` remains, AutocompleteDropdown used ≥3 times, allowEmpty for breakdown
- `src/app/funnels/page.f30.test.tsx` — funnels page imports AutocompleteDropdown, no raw `<select>` remains, handleStepChange still wired

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| File `autocomplete-dropdown.tsx` exists and exports `AutocompleteDropdown` | `autocomplete-dropdown.test.tsx` | `AutocompleteDropdown module › exports a callable component` |
| `"use client"` directive present | `autocomplete-dropdown.test.tsx` | `source contains a "use client" directive` |
| Renders with placeholder when no value selected | `autocomplete-dropdown.test.tsx` | `renders the placeholder text in initial state when value is empty` |
| Typing filters options (only matching visible) | `autocomplete-dropdown.test.tsx` | `source implements case-insensitive filtering`, `source filters the options array` |
| Arrow-down + Enter selects an option | `autocomplete-dropdown.test.tsx` | `source handles the "ArrowDown" key`, `source handles the "Enter" key` |
| Escape closes the dropdown without selecting | `autocomplete-dropdown.test.tsx` | `source handles the "Escape" key` |
| Click on an option selects it and calls onChange | `autocomplete-dropdown.test.tsx` | `source accepts and calls the onChange prop`, `source invokes onChange with the selected option's value` |
| When `allowEmpty` is true, empty/reset option available | `autocomplete-dropdown.test.tsx` | `source references the allowEmpty prop`, `source conditionally renders based on the allowEmpty value` |
| Renders an `<input>` element | `autocomplete-dropdown.test.tsx` | `renders an <input> element` |
| Selected option label shown when value is set | `autocomplete-dropdown.test.tsx` | `renders the label of the matching option when value is set` |
| Click-outside closes dropdown (memory leak free) | `autocomplete-dropdown.test.tsx` | `source uses useEffect`, `source attaches a mousedown listener`, `source removes the event listener on cleanup` |
| No `<select>` in `events/page.tsx` | `page.f30.test.tsx` (events) | `source does not contain any raw <select> elements` |
| Events page imports `AutocompleteDropdown` | `page.f30.test.tsx` (events) | `source imports from autocomplete-dropdown module` |
| No `<select>` in `insights/page.tsx` | `page.f30.test.tsx` (insights) | `source does not contain any raw <select> elements` |
| Insights page imports `AutocompleteDropdown` | `page.f30.test.tsx` (insights) | `source imports from autocomplete-dropdown module` |
| No `<select>` in `funnels/page.tsx` | `page.f30.test.tsx` (funnels) | `source does not contain any raw <select> elements` |
| Funnels page imports `AutocompleteDropdown` | `page.f30.test.tsx` (funnels) | `source imports from autocomplete-dropdown module` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: GET `/events` contains `autocomplete`** — requires a running Next.js server; `renderToStaticMarkup` in node env does not exercise the full Next.js rendering pipeline (e.g., RSC boundaries, dynamic imports). Unit tests verify the source-level replacement instead.
- **HTTP check: GET `/insights` contains `autocomplete`** — same reason as above.
- **HTTP check: GET `/funnels` contains `autocomplete`** — same reason as above.
- **Typing filters options — behavioral verification** — filtering is an interactive state change (user types → state updates → options re-render). Without `@testing-library/react` (absent from `devDependencies`) and without `jsdom` environment, interactive state transitions cannot be verified from unit tests. Source checks confirm the logic exists. Adding `@testing-library/react` + `@testing-library/user-event` + setting `environment: "jsdom"` in `vitest.config.ts` would unlock these.
- **Arrow keys navigate the dropdown list — behavioral verification** — same reason: requires DOM event simulation. Source checks confirm `ArrowDown`/`ArrowUp` handlers exist.
- **Enter selects the highlighted option — behavioral verification** — requires DOM event simulation. Source checks confirm the `Enter` handler exists.
- **Escape closes the dropdown — behavioral verification** — requires DOM event simulation. Source check confirms the `Escape` handler exists.
- **Click on an option selects it — behavioral verification** — requires DOM event simulation. Source checks confirm `onChange` is wired.
- **Saved-query restore updates the autocomplete display correctly** — requires an interactive render cycle where the `value` prop changes externally and the component re-renders with the correct label. Requires `@testing-library/react`.

## Notes for the generator

- **No `@testing-library/react` in project** — `package.json` `devDependencies` has no `@testing-library/*` packages. The existing component tests (`loading-spinner`, `empty-state`, `error-banner`, `control-label`) all use `react-dom/server` `renderToStaticMarkup`. The new component test follows this exact pattern.
- **`vitest.config.ts` environment is `"node"`** — not `"jsdom"`. DOM APIs are not available. The component must not call DOM APIs (e.g., `document.addEventListener`) outside of `useEffect`.
- **Source-level page tests will PASS immediately once the generator replaces the `<select>` elements**, regardless of whether the full interactive UX works. Behavioral correctness for interactions is left to the Evaluator's HTTP/e2e checks.
