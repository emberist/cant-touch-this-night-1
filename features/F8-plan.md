# F8 Plan

## Acceptance criteria

- [ ] Navigation is visible on all pages
- [ ] Clicking each navigation link routes to the correct page
- [ ] The active page is visually indicated in the navigation
- [ ] All 4 placeholder pages render their section name
- [ ] The root URL directs to the Event Explorer
- [ ] The layout is clean and professional

## Dependencies

Completed features: F1–F7 (all have `features/F*-done.md` sentinels).

Exact files imported or extended:

- `src/app/layout.tsx` — **MODIFY**: add sidebar navigation wrapping `{children}`
- `src/app/page.tsx` — **MODIFY**: replace default Next.js page with redirect to `/events`
- `src/app/globals.css` — **MODIFY**: may need minor CSS additions for sidebar layout

## Files to create or modify

- MODIFY `src/app/layout.tsx` — add sidebar nav component, update metadata title to "MiniPanel", wrap children in a flex layout with sidebar + main content area
- MODIFY `src/app/page.tsx` — redirect root `/` to `/events` using `redirect()` from `next/navigation`
- MODIFY `src/app/globals.css` — no changes expected (Tailwind utilities suffice), but listed as potential
- CREATE `src/components/sidebar.tsx` — client component (`'use client'`) with `usePathname` for active route highlighting; renders nav links for Event Explorer (`/events`), Insights (`/insights`), Funnels (`/funnels`), Users (`/users`); displays "MiniPanel" branding
- CREATE `src/app/events/page.tsx` — placeholder page rendering "Event Explorer" heading
- CREATE `src/app/insights/page.tsx` — placeholder page rendering "Insights" heading
- CREATE `src/app/funnels/page.tsx` — placeholder page rendering "Funnels" heading
- CREATE `src/app/users/page.tsx` — placeholder page rendering "Users" heading

## Implementation order

1. **Create `src/components/sidebar.tsx`** — client component using `usePathname` from `next/navigation` and `Link` from `next/link`. Define the 4 nav items (label, href, icon-optional). Render a vertical sidebar with "MiniPanel" title at the top, nav links below. Highlight the active link by comparing `pathname` with each href (use `pathname.startsWith(href)` for nested route support). Use Tailwind for styling: fixed-width sidebar, subtle background, hover/active states.

2. **Modify `src/app/layout.tsx`** — import `Sidebar` component. Update metadata title/description to "MiniPanel". Change the body layout to a horizontal flex container: sidebar on the left, `<main>` with `{children}` taking the remaining width. Keep the existing Geist font setup.

3. **Create the 4 placeholder page files** — each exports a default React component rendering an `<h1>` with the section name and a `data-testid` attribute for verification:
   - `src/app/events/page.tsx` — "Event Explorer" (`data-testid="page-events"`)
   - `src/app/insights/page.tsx` — "Insights" (`data-testid="page-insights"`)
   - `src/app/funnels/page.tsx` — "Funnels" (`data-testid="page-funnels"`)
   - `src/app/users/page.tsx` — "Users" (`data-testid="page-users"`)

4. **Modify `src/app/page.tsx`** — replace the default Next.js content with a `redirect('/events')` call (from `next/navigation`) so that `/` immediately navigates to the Event Explorer.

## Sprint contract

- [ ] **Type check** → `pnpm typecheck` exits 0
- [ ] **Lint check** → `pnpm lint` exits 0
- [ ] **Build check** → `pnpm build` exits 0
- [ ] **Test check** → `pnpm test` exits 0 (no regressions in existing 80 tests)
- [ ] **File check** → file `src/components/sidebar.tsx` exists and contains `'use client'` and `usePathname`
- [ ] **File check** → file `src/app/events/page.tsx` exists and contains `Event Explorer`
- [ ] **File check** → file `src/app/insights/page.tsx` exists and contains `Insights`
- [ ] **File check** → file `src/app/funnels/page.tsx` exists and contains `Funnels`
- [ ] **File check** → file `src/app/users/page.tsx` exists and contains `Users`
- [ ] **File check** → file `src/app/page.tsx` contains `redirect` (root redirects to events)
- [ ] **File check** → file `src/app/layout.tsx` contains `MiniPanel` (branding in metadata or sidebar import)
- [ ] **HTTP check** → start dev server, GET `http://localhost:3000/events` contains `Event Explorer`
- [ ] **HTTP check** → start dev server, GET `http://localhost:3000/insights` contains `Insights`
- [ ] **HTTP check** → start dev server, GET `http://localhost:3000/funnels` contains `Funnels`
- [ ] **HTTP check** → start dev server, GET `http://localhost:3000/users` contains `Users`
- [ ] **HTTP check** → start dev server, GET `http://localhost:3000/` returns a redirect (status 307 or 308) to `/events`
- [ ] **HTTP check** → every page response contains the string `MiniPanel` (sidebar branding rendered in shared layout)

## Risks and open questions

None. The spec is unambiguous for this task. The only implementation note: the `Sidebar` must be a client component because `usePathname` is a client-side hook. The placeholder pages themselves can be server components (default).
