# F13 Plan

## Acceptance criteria

- [ ] Events display in a table with timestamp, event name, identity, and properties
- [ ] Events are in reverse chronological order
- [ ] Event name filter dropdown is populated and functional
- [ ] Pagination displays page info and navigates correctly
- [ ] Resolved identity is shown (user when available, anonymous device when not)
- [ ] Properties are displayed readably
- [ ] A loading indicator appears while data is fetching
- [ ] The page looks clean and professional

## Dependencies

Completed features this builds on:
- **F8** (sidebar navigation) — `src/components/sidebar.tsx`, `src/app/layout.tsx`
- **F9** (placeholder pages) — `src/app/events/page.tsx` (stub to replace)
- **F11** (GET /api/events) — `src/app/api/events/route.ts` (GET handler returning `{ events: ResolvedEvent[], total: number }`)
- **F12** (GET /api/events/names) — `src/app/api/events/names/route.ts` (returns `{ names: string[] }`)

Exact files that will be imported or extended:
- `src/app/events/page.tsx` — replace stub with full UI
- `src/lib/types/api.ts` — import `ResolvedEvent`, `EventQueryResponse`, `EventNamesResponse`
- `src/lib/types/domain.ts` — import `PropertyValue`
- `src/lib/constants.ts` — import `DEFAULT_PAGE_SIZE`

## Files to create or modify

- MODIFY `src/app/events/page.tsx` — replace stub with full Event Explorer UI (client component with data fetching, table, filter, pagination)

That's the only file. The page is self-contained: it fetches from the two existing API endpoints and renders everything. No new API routes, no new lib modules, no new shared components needed.

If the implementation benefits from extracting sub-components for readability (e.g., EventTable, PaginationControls, EventFilterDropdown), they should live as named exports or local components within the same file, or at most in a co-located `src/app/events/` directory (e.g., `_components/` with a leading underscore to exclude from routing).

## Implementation order

1. **Convert page to client component and set up data fetching.** Add `"use client"` directive. Add state for: events array, total count, event names list, selected filter, current offset, loading flag. Add `useEffect` hooks to fetch from `GET /api/events/names` on mount and from `GET /api/events?eventName=...&limit=...&offset=...` whenever the filter or offset changes.

2. **Build the event name filter dropdown.** Render a `<select>` (or styled dropdown) at the top of the page, populated from the event names endpoint. Include an "All Events" option (empty value). On change, reset offset to 0 and set the selected event name filter, triggering a re-fetch.

3. **Build the event table.** Render a `<table>` with columns:
   - **Timestamp** — formatted readably (e.g., `Apr 14, 2026 3:42 PM`) using `Intl.DateTimeFormat` or `toLocaleString`
   - **Event Name** — with a colored badge/pill
   - **Identity** — show `resolvedUserId` when available; show `deviceId` with an "Anonymous" indicator when not
   - **Properties** — key-value pairs rendered inline, truncated if many (e.g., show first 3 with an overflow indicator)
   
   Use alternating row backgrounds for readability.

4. **Build pagination controls.** Below the table, render:
   - Page info text: "Showing X–Y of Z" (computed from offset, limit, total)
   - Previous / Next buttons
   - Previous disabled when offset === 0; Next disabled when offset + limit >= total
   - On click, update offset state (triggering re-fetch)

5. **Add loading state.** Show a loading indicator (spinner or skeleton) while data is being fetched. Replace or overlay the table content during loading.

6. **Visual polish.** Ensure consistent styling with the rest of the app:
   - `p-8` page padding, `text-2xl font-semibold` heading
   - Zinc-based color palette for table rows, borders, hover states
   - `data-testid="page-events"` preserved on the heading
   - Responsive table (horizontal scroll on narrow viewports)

## Sprint contract

- [ ] Type check: `pnpm typecheck` exits 0
- [ ] Lint check: `pnpm lint` exits 0
- [ ] Build check: `pnpm build` exits 0
- [ ] Test suite: `pnpm test` exits with 0 failures
- [ ] File `src/app/events/page.tsx` exists and contains `"use client"`
- [ ] HTTP check: GET `http://localhost:3000/events` contains `data-testid="page-events"`
- [ ] HTTP check: GET `http://localhost:3000/events` contains a `<table` element (the event table is rendered)
- [ ] HTTP check: GET `http://localhost:3000/events` contains text "Showing" (pagination info is present)
- [ ] HTTP check: GET `http://localhost:3000/events` contains a `<select` element (event name filter dropdown is present)

## Risks and open questions

- **No charting library needed.** This is a table view, not a chart — pure HTML/Tailwind is sufficient.
- **Client component data fetching pattern.** Next.js 16 pages are server components by default. This page needs `"use client"` because it has interactive state (filter, pagination). Data is fetched via `fetch()` from the client to the API routes. An alternative would be server-side data fetching with search params, but client-side is simpler for interactive filtering/pagination and consistent with the spec's "loading indicator while data is fetching" requirement.
- **Property display truncation.** The spec says "truncated if there are many" but doesn't define the threshold. Using 3 visible properties with a "+N more" indicator is a reasonable default.
- **Timestamp formatting.** Using the browser's `Intl.DateTimeFormat` for locale-aware formatting. Hydration mismatch risk if server-rendered — mitigated by being a client component that fetches data client-side.
