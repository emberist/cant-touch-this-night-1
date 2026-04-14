# F27 Plan

## Acceptance criteria
- [ ] Every page shows a loading indicator while data is fetching
- [ ] Every page shows an appropriate empty state when no data exists
- [ ] API errors are displayed as user-friendly messages (not raw dumps)
- [ ] Error states include a retry option where applicable
- [ ] No blank pages exist in any state (loading, empty, error, or data present)
- [ ] Empty/loading/error states are visually consistent across all pages

## Dependencies
Completed features: F1–F26 (all done). This feature modifies all four UI pages and their sub-components.

Files that will be imported or extended:
- `src/app/events/page.tsx` — Event Explorer page
- `src/app/insights/page.tsx` — Insights page
- `src/app/funnels/page.tsx` — Funnels page
- `src/app/users/page.tsx` — Users page (delegates to UserSearch)
- `src/app/users/[userId]/page.tsx` — User Profile page (delegates to UserTimeline)
- `src/components/users/user-search.tsx` — UserSearch component with inline loading/error/empty states
- `src/components/users/user-timeline.tsx` — UserTimeline component with inline loading/error states
- `src/components/insights/trends-chart.tsx` — TrendsChart with inline loading spinner
- `src/components/funnels/funnel-chart.tsx` — FunnelChart with inline empty state

## Problem analysis

Current inconsistencies across the codebase:

1. **Loading spinners** duplicated in 5 places with varying sizes (w-5/w-6/w-7), varying text ("Loading events...", "Searching...", "Loading profile..."), and slightly different markup.
2. **Error banners** duplicated in 5 places — inline in events/insights/funnels pages, extracted sub-components in user-search and user-timeline. The events page duplicates its entire fetch logic inside the retry handler (lines 318-336).
3. **Empty states** are context-specific but share no structural pattern — some have secondary text, some don't; some have actions, some don't.
4. **No `res.ok` checking**: Only `user-timeline.tsx` checks `res.ok`. All other fetch calls (9 total across events, insights, funnels, user-search) silently call `.json()` on error responses, meaning HTTP 500s produce silent failures or confusing runtime errors caught by generic `.catch()`.
5. **No React error boundary**: No `error.tsx` exists anywhere — a React rendering error would show a blank page or Next.js's default error overlay in production.

## Files to create or modify

- CREATE `src/components/ui/loading-spinner.tsx` — shared loading spinner with configurable label
- CREATE `src/components/ui/empty-state.tsx` — shared empty state with title, description, optional action
- CREATE `src/components/ui/error-banner.tsx` — shared error banner with retry button
- CREATE `src/app/error.tsx` — root-level React error boundary (catches rendering errors)
- MODIFY `src/app/events/page.tsx` — use shared components; add `res.ok` check on fetch; remove duplicated retry logic
- MODIFY `src/app/insights/page.tsx` — use shared components for empty states and error banner; add `res.ok` check on fetch
- MODIFY `src/app/funnels/page.tsx` — use shared components for empty state, spinner, error banner; add `res.ok` check on fetch
- MODIFY `src/components/users/user-search.tsx` — use shared components; add `res.ok` check on fetch
- MODIFY `src/components/users/user-timeline.tsx` — use shared components (already checks `res.ok`)
- MODIFY `src/components/insights/trends-chart.tsx` — use shared LoadingSpinner for its loading state
- MODIFY `src/components/funnels/funnel-chart.tsx` — use shared EmptyState for its empty state

## Implementation order

1. **Create `src/components/ui/loading-spinner.tsx`** — A shared spinner component accepting an optional `label` string prop (defaults to "Loading..."). Uses the same visual pattern as existing spinners (border-based CSS animation) but with consistent sizing (w-5 h-5). Exported as default.

2. **Create `src/components/ui/empty-state.tsx`** — A shared empty state component accepting `title` (required string), `description` (optional string), and `action` (optional ReactNode for a button/link). Centered layout with consistent padding (py-16). Exported as default.

3. **Create `src/components/ui/error-banner.tsx`** — A shared error banner component accepting `message` (string) and `onRetry` (optional callback). Red-tinted banner with the existing consistent style (bg-red-50, border-red-200, etc.). Shows "Retry" button only when `onRetry` is provided. Exported as default.

4. **Create `src/app/error.tsx`** — A `"use client"` error boundary component following Next.js conventions. Accepts `error` and `reset` props. Displays a user-friendly message using the shared ErrorBanner component with the `reset` callback as the retry action. Wraps in a centered layout so it doesn't appear as a blank page.

5. **Modify `src/app/events/page.tsx`** — Replace the inline `LoadingSpinner` sub-component (lines 93-102) with the shared one. Replace the inline `EmptyState` sub-component (lines 104-127) with the shared one. Replace the inline error banner JSX (lines 313-343) with the shared `ErrorBanner` — this also eliminates the duplicated fetch logic in the retry handler (use a retry callback that re-triggers the useEffect instead). Add `res.ok` check to both fetch calls (lines 253 and 235) — throw on non-ok responses so the `.catch()` fires.

6. **Modify `src/app/insights/page.tsx`** — Replace inline empty state JSX blocks (lines 400-407 and 413-420) with the shared `EmptyState`. Replace the inline error banner (lines 380-394) with the shared `ErrorBanner`. Add `res.ok` check to the trends fetch (line 189) and property metadata fetch (line 147).

7. **Modify `src/app/funnels/page.tsx`** — Replace the inline spinner (lines 268-270) with the shared `LoadingSpinner`. Replace the inline empty state (lines 277-284) with the shared `EmptyState`. Replace the inline error banner (lines 249-263) with the shared `ErrorBanner`. Add `res.ok` check to the funnel analysis fetch (line 126).

8. **Modify `src/components/users/user-search.tsx`** — Replace the inline `LoadingSpinner` (lines 51-60), `EmptyState` (lines 62-77), `InitialState` (lines 79-87), and `ErrorState` (lines 89-108) sub-components with imports from the shared UI components. Add `res.ok` check to the search fetch (line 180).

9. **Modify `src/components/users/user-timeline.tsx`** — Replace the inline `LoadingSpinner` (lines 60-69) and `ErrorState` (lines 71-90) sub-components with imports from the shared UI components. Already checks `res.ok`.

10. **Modify `src/components/insights/trends-chart.tsx`** — Replace the inline loading spinner (lines 150-155) with the shared `LoadingSpinner` component for visual consistency.

11. **Modify `src/components/funnels/funnel-chart.tsx`** — Replace the inline empty state (lines 21-26) with the shared `EmptyState` component for visual consistency.

## Sprint contract

- [ ] Type check (`pnpm typecheck`) exits 0
- [ ] Build (`pnpm build`) exits 0
- [ ] Lint (`pnpm lint`) exits 0
- [ ] Test suite (`pnpm test`) passes with 0 failures
- [ ] File `src/components/ui/loading-spinner.tsx` exists and exports a default component
- [ ] File `src/components/ui/empty-state.tsx` exists and exports a default component
- [ ] File `src/components/ui/error-banner.tsx` exists and exports a default component
- [ ] File `src/app/error.tsx` exists and exports a default component
- [ ] HTTP check: GET `http://localhost:3000/events` contains `data-testid="page-events"`
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `data-testid="page-insights"`
- [ ] HTTP check: GET `http://localhost:3000/funnels` contains `data-testid="page-funnels"`
- [ ] HTTP check: GET `http://localhost:3000/users` contains `data-testid="page-users"`

## Risks and open questions

1. **Existing tests may assert on inline sub-component structure**: Tests in `src/app/events/page.tsx`, `src/app/insights/page.test.tsx`, `src/app/funnels/page.test.tsx`, `src/components/users/user-search.test.ts`, and `src/components/users/user-timeline.test.ts` may reference the inline sub-components by name or test specific markup patterns that will change. The developer must run the full test suite after each page modification and fix any broken assertions.

2. **TrendsChart loading prop**: `TrendsChart` accepts a `loading` boolean and renders its own spinner. After step 10 replaces the inline spinner with the shared one, the Insights page's `<TrendsChart series={[]} loading={true} />` call must still work correctly. The developer should verify the chart's loading state renders the shared spinner.

3. **Port availability**: HTTP checks assume port 3000. If the dev server binds to a different port, adjust accordingly.
