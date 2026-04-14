# F31 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/unit/f31-constants.test.ts` — verifies `MAX_MULTI_EVENTS = 5` exported from `src/lib/constants.ts`
- `tests/unit/f31-multi-dropdown.test.ts` — verifies `src/components/ui/multi-autocomplete-dropdown.tsx` exists with correct structure, props, data-testid, chip UI, keyboard navigation, and max-reached behaviour (source analysis via `readFileSync`)
- `tests/unit/f31-insights-page.test.ts` — verifies `src/app/insights/page.tsx` has been updated with multi-event state, `MultiAutocompleteDropdown`, `Promise.all`, breakdown mutual exclusion, `getCurrentConfig`/`handleLoad` updates, and all F12/F29/F30 regressions still pass (source analysis via `readFileSync`)

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `src/lib/constants.ts` contains `MAX_MULTI_EVENTS` | `f31-constants.test.ts` | MAX_MULTI_EVENTS is defined (exported from constants) |
| `MAX_MULTI_EVENTS` equals 5 | `f31-constants.test.ts` | MAX_MULTI_EVENTS equals 5 |
| `src/components/ui/multi-autocomplete-dropdown.tsx` exists and exports `MultiAutocompleteDropdown` | `f31-multi-dropdown.test.ts` | file exists on disk; contains export default; references MultiAutocompleteDropdown by name |
| Component accepts `values: string[]`, `onChange`, `max`, `options`, `placeholder` props | `f31-multi-dropdown.test.ts` | props suite (5 tests) |
| `data-testid="multi-event-selector"` on container | `f31-multi-dropdown.test.ts` | contains data-testid="multi-event-selector" |
| Chip/tag removal UI for selected values | `f31-multi-dropdown.test.ts` | renders removable chips; maps over values |
| Keyboard: ArrowDown, ArrowUp, Enter, Escape, Backspace | `f31-multi-dropdown.test.ts` | keyboard navigation suite (5 tests) |
| Input hidden / hint shown when `values.length >= max` | `f31-multi-dropdown.test.ts` | references max in a conditional |
| Imports `AutocompleteOption` from `autocomplete-dropdown` | `f31-multi-dropdown.test.ts` | imports AutocompleteOption from autocomplete-dropdown |
| `src/app/insights/page.tsx` contains `selectedEvents` state variable | `f31-insights-page.test.ts` | contains selectedEvents state; initialised as array |
| Old `selectedEvent` single-string state removed | `f31-insights-page.test.ts` | does NOT still use the old single selectedEvent state pattern |
| Imports `MultiAutocompleteDropdown` | `f31-insights-page.test.ts` | imports MultiAutocompleteDropdown component; imports from multi-autocomplete-dropdown module; renders `<MultiAutocompleteDropdown` |
| `data-testid="multi-event-selector"` present in insights page | `f31-insights-page.test.ts` | contains data-testid="multi-event-selector" |
| Imports `MAX_MULTI_EVENTS` and passes as `max` prop | `f31-insights-page.test.ts` | imports MAX_MULTI_EVENTS; passes MAX_MULTI_EVENTS as max prop |
| `Promise.all` for parallel multi-event fetching | `f31-insights-page.test.ts` | contains Promise.all; maps over selectedEvents |
| Breakdown disabled when > 1 event selected | `f31-insights-page.test.ts` | references selectedEvents.length; guard `> 1`; clears breakdownBy |
| `getCurrentConfig()` includes `selectedEvents` | `f31-insights-page.test.ts` | getCurrentConfig returns selectedEvents field |
| `handleLoad()` backward-compat with old `selectedEvent` string | `f31-insights-page.test.ts` | handles selectedEvents array (new); handles legacy selectedEvent string |
| `selectedEvents.length > 1` mutually excludes breakdown (clears it) | `f31-insights-page.test.ts` | clears breakdownBy when switching to multi-event mode |
| [regression] `data-testid="page-insights"` still present | `f31-insights-page.test.ts` | data-testid="page-insights" still present |
| [regression] "Total Events" measure still present | `f31-insights-page.test.ts` | "Total Events" measure option still present |
| [regression] "Unique Users" measure still present | `f31-insights-page.test.ts` | "Unique Users" measure option still present |
| [regression] TrendsChart still imported/used | `f31-insights-page.test.ts` | TrendsChart component is still imported and used |
| [regression] Granularity toggle still present | `f31-insights-page.test.ts` | Granularity toggle (Daily / Weekly) still present |
| [regression] Date range presets still present | `f31-insights-page.test.ts` | Date range presets logic still present |
| [regression] SavedQueriesDropdown (F29) still wired | `f31-insights-page.test.ts` | SavedQueriesDropdown imported and rendered; type='trends' |
| [regression] AutocompleteDropdown (F30) still used for other selectors | `f31-insights-page.test.ts` | AutocompleteDropdown still used for non-event selectors |

## Baseline state

As of writing (pre-implementation), running `pnpm vitest run` on the three test files produces:

- **50 tests total**: 36 fail (expected — implementation not written yet), 14 pass (regression/existence checks that verify pre-existing code)
- The 14 passing tests are all F12/F29/F30 regression checks in `f31-insights-page.test.ts` — they verify existing Insights page content that must not regress

When the generator completes the implementation, all 50 tests should pass.

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: GET `/insights` contains `data-testid="page-insights"`** — requires a running Next.js server; cannot be verified with a unit test (source analysis covers the static assertion, but SSR rendering requires the server).
- **HTTP check: GET `/insights` contains `Total Events`** — same reason as above.
- **HTTP check: GET `/insights` contains `multi-event-selector` or `multi-autocomplete`** — same reason; the component is client-rendered and the testid appears after React hydration.
- **Works with all chart types (line, bar, area)** — multi-series rendering correctness across chart types requires DOM/visual inspection; the chart component (`TrendsChart`) already handles multi-series from F16 and no changes are needed there per the plan, so a Playwright smoke test is sufficient.
- **Series are color-coded and labeled in the legend** — visual output verification requires browser rendering.
- **Single event selection works as before (full functional regression)** — source analysis covers the structural regression; full behaviour requires an E2E test with a live server and sample data.
- **`selectedEvents.length` initialised as `[]` on new `handleLoad` with `selectedEvents` key** — the backward-compat logic is verified structurally (source contains the right branches), but the actual runtime restoration of state from a saved query requires a React component test or E2E.
