# F30 Plan

## Acceptance criteria
- [ ] Typing in a selector filters the available options
- [ ] Clicking an option selects it
- [ ] Arrow keys navigate the dropdown list
- [ ] Enter selects the highlighted option
- [ ] Escape closes the dropdown
- [ ] Applied to event selectors on all pages
- [ ] Applied to property selectors on the Insights page

## Dependencies
All features F1–F29 are complete (sentinel files exist for all).

Key files that will be imported or extended:
- `src/app/events/page.tsx` — Event Explorer page, lines 254–266: event name `<select>`
- `src/app/insights/page.tsx` — Insights page, lines 295–306: event `<select>`, lines 323–336: property `<select>`, lines 366–377: breakdown `<select>`
- `src/app/funnels/page.tsx` — Funnels page, lines 193–204: per-step event `<select>` (dynamic, rendered in a loop)
- `src/components/ui/control-label.tsx` — shared label component (used alongside selectors)

API endpoints providing option data (no changes needed):
- `GET /api/events/names` → `{ names: string[] }`
- `GET /api/events/properties?eventName=X` → `{ properties: { key: string; type: "string" | "number" }[] }`

## Files to create or modify
- CREATE `src/components/ui/autocomplete-dropdown.tsx` — the reusable searchable dropdown component
- CREATE `src/components/ui/autocomplete-dropdown.test.tsx` — unit tests for the component
- MODIFY `src/app/events/page.tsx` — replace event name `<select>` with `<AutocompleteDropdown>`
- MODIFY `src/app/insights/page.tsx` — replace event, property, and breakdown `<select>` elements with `<AutocompleteDropdown>`
- MODIFY `src/app/funnels/page.tsx` — replace per-step event `<select>` elements with `<AutocompleteDropdown>`

## Implementation order

1. **Create `src/components/ui/autocomplete-dropdown.tsx`**
   Build a self-contained, client-side `AutocompleteDropdown` component with these props:
   - `options: { label: string; value: string }[]`
   - `value: string` (currently selected value)
   - `onChange: (value: string) => void`
   - `placeholder?: string` (e.g. "Select an event…", "All Events")
   - `allowEmpty?: boolean` (when true, show an option to clear/reset selection, rendered with the placeholder text)
   - `className?: string` (outer container class override)

   Internal behavior:
   - A text `<input>` that controls a filter string. When closed, shows the selected option's label (or placeholder).
   - On focus/click, opens a dropdown panel showing filtered options.
   - Typing filters options case-insensitively against label text.
   - Highlighted option tracked via state index; arrow-up/arrow-down moves it, Enter selects, Escape closes.
   - Click on an option selects it and closes.
   - Clicking outside the component closes the dropdown (use a `ref` + `mousedown` listener).
   - Match the existing `<select>` styling: `text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500`.
   - Dropdown panel: positioned absolutely below the input, max-height with scroll, same border/bg styling.
   - Highlighted item gets a background highlight (`bg-zinc-100 dark:bg-zinc-800`).
   - Must include `"use client"` directive.

2. **Create `src/components/ui/autocomplete-dropdown.test.tsx`**
   Unit tests using vitest + React Testing Library (or DOM assertions):
   - Renders with placeholder when no value selected.
   - Typing filters options (only matching options visible).
   - Arrow-down + Enter selects an option and calls `onChange`.
   - Escape closes the dropdown without selecting.
   - Click on an option selects it and calls `onChange`.
   - When `allowEmpty` is true, the empty/reset option is available.

3. **Modify `src/app/events/page.tsx`**
   - Import `AutocompleteDropdown` from `@/components/ui/autocomplete-dropdown`.
   - Convert `eventNames` array to `options` format: `eventNames.map(n => ({ label: n, value: n }))`.
   - Replace the `<select>` at lines 254–266 with:
     ```
     <AutocompleteDropdown
       options={eventNameOptions}
       value={selectedEventName}
       onChange={handleFilterChange}
       placeholder="All Events"
       allowEmpty
     />
     ```
   - Remove the `<label htmlFor="event-name-filter">` wrapper (the autocomplete is self-contained; the existing "Filter by event" label text can remain as regular text or be kept inline).

4. **Modify `src/app/insights/page.tsx`**
   - Import `AutocompleteDropdown`.
   - Replace event selector `<select>` (lines 295–306) with `<AutocompleteDropdown>` using `eventNames` mapped to options, placeholder `"Select an event…"`.
   - Replace numeric property selector `<select>` (lines 323–336) with `<AutocompleteDropdown>` using `properties.filter(p => p.type === "number").map(p => ({ label: p.key, value: p.key }))`, placeholder `"Select a property..."`.
   - Replace breakdown selector `<select>` (lines 366–377) with `<AutocompleteDropdown>` using `properties.map(p => ({ label: p.key, value: p.key }))`, placeholder `"None"`, `allowEmpty`.

5. **Modify `src/app/funnels/page.tsx`**
   - Import `AutocompleteDropdown`.
   - Replace the per-step `<select>` (lines 193–204) with `<AutocompleteDropdown>` using `eventNames` mapped to options, placeholder `"Select an event…"`.
   - The `onChange` callback calls `handleStepChange(index, value)` — pass a closure per step.

## Sprint contract

- [ ] Test suite → 0 failures (`bun run test`)
- [ ] Linter → exit 0 (`bun run lint`)
- [ ] Type check → exit 0 (`bun run typecheck`)
- [ ] Build → exit 0 (`bun run build`)
- [ ] File `src/components/ui/autocomplete-dropdown.tsx` exists and exports a default or named `AutocompleteDropdown` component
- [ ] File `src/components/ui/autocomplete-dropdown.test.tsx` exists
- [ ] HTTP check: GET `http://localhost:3000/events` contains `autocomplete` (the component renders an input with role or data attribute)
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `autocomplete`
- [ ] HTTP check: GET `http://localhost:3000/funnels` contains `autocomplete`
- [ ] No `<select>` elements remain in `src/app/events/page.tsx` for event name filtering
- [ ] No `<select>` elements remain in `src/app/insights/page.tsx` for event, property, or breakdown selection
- [ ] No `<select>` elements remain in `src/app/funnels/page.tsx` for funnel step event selection

## Risks and open questions

1. **Funnels step loop**: Each funnel step renders its own autocomplete instance. The component must be stateless enough (controlled via `value`/`onChange`) that N instances in a loop don't interfere with each other. Ensure each dropdown's open/close state and filter text are isolated per instance.
2. **Click-outside handling**: The component needs a `mousedown` listener on `document` to close when clicking outside. This must be cleaned up on unmount to avoid memory leaks — use `useEffect` cleanup.
3. **Saved queries restore flow**: When a saved query is loaded on Insights or Funnels, the `value` prop updates externally. The autocomplete must respond to controlled `value` changes and display the correct label. This is standard controlled-component behavior but worth verifying.
4. **No existing React testing library dependency**: The project uses `vitest` but may not have `@testing-library/react` installed. The test file may need to use basic DOM rendering or the dependency may need to be added. Check `package.json` devDependencies before writing tests — if absent, either add it or write tests using `vitest` + `react-dom/test-utils` or pure DOM assertions.
