# F31 Plan

## Acceptance criteria

- [ ] Users can select multiple event types (up to 5)
- [ ] Each selected event appears as a separate series on the chart
- [ ] Series are color-coded and labeled in the legend
- [ ] Works with all chart types (line, bar, area)
- [ ] Breakdown is disabled when multiple events are selected
- [ ] Single event selection works as before (no regression)

## Dependencies

Completed features this builds on:
- F12 (Trends Chart UI / Insights page) — `features/F12-done.md`
- F16 (Insights UI — Property Breakdown Controls) — `features/F16-done.md`
- F30 (Searchable Autocomplete Dropdown) — `features/F30-done.md`

Exact file paths that will be imported or extended:
- `src/app/insights/page.tsx` — main Insights page (single-event selector, all controls, chart rendering)
- `src/components/ui/autocomplete-dropdown.tsx` — current single-select autocomplete component (reference for styling)
- `src/components/insights/trends-chart.tsx` — already supports multi-series rendering (no changes needed)
- `src/lib/constants.ts` — shared constants (add MAX_MULTI_EVENTS)
- `src/lib/types/api.ts` — type imports for TrendsResponse, TrendsSeries, etc. (no changes needed)
- `src/lib/colors.ts` — CHART_COLORS array (10 colors, sufficient for 5 events)
- `src/app/api/trends/route.ts` — existing trends API (no changes needed; UI makes parallel single-event requests)

## Files to create or modify

- MODIFY `src/lib/constants.ts` — add `MAX_MULTI_EVENTS = 5`
- CREATE `src/components/ui/multi-autocomplete-dropdown.tsx` — chip-based multi-select autocomplete component
- CREATE `src/components/ui/multi-autocomplete-dropdown.test.tsx` — unit tests for multi-select component
- MODIFY `src/app/insights/page.tsx` — replace single-event selector with multi-select, add parallel fetch logic, disable breakdown when >1 event selected
- CREATE `src/app/insights/page.f31.test.tsx` — F31-specific unit tests

## Implementation order

1. **Add constant** — Add `MAX_MULTI_EVENTS = 5` to `src/lib/constants.ts`.

2. **Create multi-select autocomplete component** — Create `src/components/ui/multi-autocomplete-dropdown.tsx`. This is a chip-based variant of the existing `AutocompleteDropdown`:
   - Props: `options: AutocompleteOption[]`, `values: string[]`, `onChange: (values: string[]) => void`, `max?: number`, `placeholder?: string`, `className?: string`
   - Selected items render as removable chips/tags above the input
   - Input filters unselected options as the user types
   - Clicking an option adds it to `values`; clicking a chip's X removes it
   - Keyboard: ArrowDown/ArrowUp navigate, Enter selects highlighted, Escape closes, Backspace on empty input removes last chip
   - When `values.length >= max`, hide the input and show a "max reached" hint
   - Reuse the same visual styling (border, focus ring, text size, dropdown shadow) as `autocomplete-dropdown.tsx`
   - Add `data-testid="multi-event-selector"` to the container

3. **Create multi-select component tests** — Create `src/components/ui/multi-autocomplete-dropdown.test.tsx` with basic existence and structure tests.

4. **Modify Insights page for multi-event** — In `src/app/insights/page.tsx`:
   - Replace `const [selectedEvent, setSelectedEvent] = useState<string>("")` with `const [selectedEvents, setSelectedEvents] = useState<string[]>([])`
   - Replace the single-select `AutocompleteDropdown` for event with the new `MultiAutocompleteDropdown`
   - In `fetchTrends`: when `selectedEvents.length > 1`, make parallel `fetch` calls (one per event using `Promise.all`), merge the returned `series` arrays into a single array (each series already named by event name from the API)
   - When `selectedEvents.length === 1`, keep existing behavior (single fetch, breakdown and all measures available)
   - When `selectedEvents.length > 1`: clear `breakdownBy` to `""`, disable the "Break down by" dropdown (pass `disabled` prop or conditionally render), and force measure to `total_events` or `unique_users` if a numeric measure was active (since property metadata is event-specific). Alternatively, keep numeric measures allowed but fetch properties from the first selected event — spec doesn't mandate disabling them. The safest approach: disable numeric measures + breakdown when multi-event, auto-reset measure to `total_events` if a numeric measure was active.
   - Update `getCurrentConfig()` to include `selectedEvents` array
   - Update `handleLoad()` to restore `selectedEvents` from config (with fallback: if config has `selectedEvent` string, wrap in array for backward compat with saved queries from before F31)
   - Property metadata fetch: skip when `selectedEvents.length !== 1` (clear properties state)

5. **Create F31 test file** — Create `src/app/insights/page.f31.test.tsx`:
   - Verify the source file contains `selectedEvents` state (multi-event state)
   - Verify the source file imports `MultiAutocompleteDropdown` or contains `multi-autocomplete`
   - Verify the source file contains `data-testid="multi-event-selector"`
   - Verify the initial render still contains `data-testid="page-insights"` (regression)
   - Verify the initial render still contains measure options "Total Events" and "Unique Users" (regression)
   - Verify the source file contains `MAX_MULTI_EVENTS` import
   - Verify the source file contains `Promise.all` (parallel fetching pattern)

## Sprint contract

- [ ] Test suite (`pnpm test`) -> 0 failures
- [ ] Linter (`pnpm lint`) -> exit 0
- [ ] Type check (`pnpm typecheck`) -> exit 0
- [ ] Build (`pnpm build`) -> exit 0
- [ ] File `src/components/ui/multi-autocomplete-dropdown.tsx` exists and exports `MultiAutocompleteDropdown` (or default export)
- [ ] File `src/lib/constants.ts` contains `MAX_MULTI_EVENTS`
- [ ] File `src/app/insights/page.tsx` contains `selectedEvents` state variable (multi-event state)
- [ ] File `src/app/insights/page.tsx` contains `Promise.all` (parallel multi-event fetching)
- [ ] File `src/app/insights/page.tsx` contains `data-testid="multi-event-selector"` or renders the multi-select component
- [ ] File `src/app/insights/page.tsx` contains logic to disable breakdown when multiple events are selected (e.g., `selectedEvents.length > 1` guard near `breakdownBy`)
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `data-testid="page-insights"`
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `Total Events`
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `multi-event-selector` or `multi-autocomplete`

## Risks and open questions

1. **Numeric measures with multi-event**: When multiple events are selected, property metadata comes from the single-event API (`/api/events/properties?eventName=...`). With multiple events selected, it's ambiguous which event's properties to show. The safest UX is to restrict to `total_events` and `unique_users` when multi-event is active, resetting any active numeric measure. The spec does not explicitly address this case.

2. **Saved query backward compatibility**: Existing saved queries store `selectedEvent: string`. The `handleLoad` function must handle both the old `selectedEvent` (string) and the new `selectedEvents` (string[]) config shapes to avoid breaking previously saved queries.

3. **Breakdown + multi-event mutual exclusion**: The spec says "breakdowns should be disabled when multiple events are selected." If the user has a breakdown active and then adds a second event, the breakdown must be automatically cleared. Conversely, if only one event is selected, breakdowns must re-enable seamlessly.
