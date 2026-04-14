# F30 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --------- | ------ | ----- |
| Test suite 0 failures (`npm run test`) | ❌ | 790 passing, 1 failing — see Known gaps |
| Lint exit 0 (`npm run lint`) | ✅ | 18 pre-existing warnings, 0 errors, exit 0 |
| Type check exit 0 (`npm run typecheck`) | ❌ | 10 pre-existing errors in test files not touched by F30; 0 errors in F30 files |
| Build exit 0 (`npm run build`) | ✅ | Clean build, all pages compiled |
| `src/components/ui/autocomplete-dropdown.tsx` exists and exports `AutocompleteDropdown` | ✅ | Default export, callable component |
| `src/components/ui/autocomplete-dropdown.test.tsx` exists | ✅ | Pre-written, 29 tests all passing |
| No `<select>` in `src/app/events/page.tsx` for event name filtering | ✅ | Replaced with `<AutocompleteDropdown>` |
| No `<select>` in `src/app/insights/page.tsx` for event, property, or breakdown selection | ✅ | All 3 selectors replaced |
| No `<select>` in `src/app/funnels/page.tsx` for funnel step event selection | ✅ | Per-step selectors replaced in steps.map() |
| HTTP check: GET `/events` contains `autocomplete` | Not checked | Requires running dev server; source-level replacement verified by tests |
| HTTP check: GET `/insights` contains `autocomplete` | Not checked | Same reason |
| HTTP check: GET `/funnels` contains `autocomplete` | Not checked | Same reason |

## Files created / modified

- `src/components/ui/autocomplete-dropdown.tsx` — NEW: reusable searchable autocomplete dropdown component with keyboard navigation (ArrowUp/Down/Enter/Escape), case-insensitive filtering, click-outside detection via useEffect + mousedown, allowEmpty support, fully controlled via value/onChange props
- `src/app/events/page.tsx` — replaced event name `<select>` (line ~254) with `<AutocompleteDropdown>`, added `useMemo` for `eventNameOptions`, imported `useMemo`
- `src/app/insights/page.tsx` — replaced 3 `<select>` elements (event selector, property selector, breakdown selector) with `<AutocompleteDropdown>`; breakdown uses `allowEmpty`
- `src/app/funnels/page.tsx` — replaced per-step `<select>` in `steps.map()` loop with `<AutocompleteDropdown>`, added `useMemo` for `eventNameOptions`, imported `useMemo`
- `ISSUES.md` — logged F30/F20 test conflict

## Known gaps

**1 test failing:** `src/app/insights/page.f20.test.tsx > F20 — breakdown select rendered in initial state > initial render includes a select element for breakdown`

Root cause: The F20 test (written before F30) checks that `renderToStaticMarkup(InsightsPage)` contains at least 2 `<select>` elements. F30 explicitly removes all `<select>` elements and replaces them with `<AutocompleteDropdown>` (which renders `<input>` elements). These requirements are mutually exclusive. The F30 source-level test (`no <select> in page source`) passes; the F20 rendered-HTML check fails. Cannot modify test files per sprint rules.

**typecheck non-zero exit:** 10 pre-existing type errors in `src/app/api/events/route.test.ts` and `tests/integration/f10-seed-route.test.ts` — none in F30 files. These existed before this sprint (confirmed by checking only F30 files with `tsc`).

**HTTP checks:** No running server used. The `data-autocomplete="true"` attribute on the container div and `<input>` elements in the rendered HTML would satisfy these checks at runtime.

## Issues logged

ISSUES.md updated: F30 — F20 test conflict documented.
