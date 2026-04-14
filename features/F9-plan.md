# F9 Plan

## Acceptance criteria

(From SPEC.md Task 7 — "Navigation and Page Structure")

- [ ] Navigation is visible on all pages
- [ ] Clicking each navigation link routes to the correct page
- [ ] The active page is visually indicated in the navigation
- [ ] All 4 placeholder pages render their section name
- [ ] The root URL directs to the Event Explorer
- [ ] The layout is clean and professional

## Dependencies

Completed features: F1–F8 (all have `features/F*-done.md` sentinels).

**Critical dependency — F8** already implemented the full scope of this feature:
- `src/components/sidebar.tsx` — client component with `usePathname`, nav links to all 4 sections, "MiniPanel" branding, active route highlighting
- `src/app/layout.tsx` — imports `Sidebar`, wraps children in flex layout with sidebar + main content
- `src/app/page.tsx` — `redirect("/events")` for root URL
- `src/app/events/page.tsx` — placeholder rendering "Event Explorer" with `data-testid="page-events"`
- `src/app/insights/page.tsx` — placeholder rendering "Insights" with `data-testid="page-insights"`
- `src/app/funnels/page.tsx` — placeholder rendering "Funnels" with `data-testid="page-funnels"`
- `src/app/users/page.tsx` — placeholder rendering "Users" with `data-testid="page-users"`

## Files to create or modify

No files need to be created or modified. All code is already in place from F8.

If verification reveals any gaps (e.g. a missing `data-testid` or incorrect redirect), the following files would be touched:
- MODIFY `src/app/events/page.tsx` (only if content verification fails)
- MODIFY `src/app/insights/page.tsx` (only if content verification fails)
- MODIFY `src/app/funnels/page.tsx` (only if content verification fails)
- MODIFY `src/app/users/page.tsx` (only if content verification fails)
- MODIFY `src/app/page.tsx` (only if redirect verification fails)

## Implementation order

1. **Verify all four placeholder pages** — confirm each page file exists, exports a default component, renders the correct section name ("Event Explorer", "Insights", "Funnels", "Users"), and includes a `data-testid` attribute.

2. **Verify root redirect** — confirm `src/app/page.tsx` calls `redirect("/events")` from `next/navigation`.

3. **Verify sidebar integration** — confirm `src/app/layout.tsx` imports and renders `Sidebar`, and the layout wraps children correctly.

4. **Run toolchain checks** — run `pnpm typecheck`, `pnpm lint`, `pnpm build`, and `pnpm test` to confirm no regressions.

5. **Fix any gaps** — if any verification step fails, make the minimal correction. This is unlikely given F8 was approved.

## Sprint contract

- [ ] Type check: `pnpm typecheck` exits 0
- [ ] Lint check: `pnpm lint` exits 0
- [ ] Build check: `pnpm build` exits 0
- [ ] Test check: `pnpm test` exits 0 (no regressions)
- [ ] File check: `src/app/events/page.tsx` exists and contains `Event Explorer`
- [ ] File check: `src/app/insights/page.tsx` exists and contains `Insights`
- [ ] File check: `src/app/funnels/page.tsx` exists and contains `Funnels`
- [ ] File check: `src/app/users/page.tsx` exists and contains `Users`
- [ ] File check: `src/app/page.tsx` contains `redirect`
- [ ] File check: `src/components/sidebar.tsx` exists and contains `MiniPanel`
- [ ] File check: `src/app/layout.tsx` contains `Sidebar`
- [ ] HTTP check: GET `http://localhost:3000/events` contains `Event Explorer`
- [ ] HTTP check: GET `http://localhost:3000/insights` contains `Insights`
- [ ] HTTP check: GET `http://localhost:3000/funnels` contains `Funnels`
- [ ] HTTP check: GET `http://localhost:3000/users` contains `Users`
- [ ] HTTP check: GET `http://localhost:3000/` returns redirect (status 307 or 308) to `/events`
- [ ] HTTP check: GET `http://localhost:3000/events` contains `MiniPanel` (sidebar branding in layout)

## Risks and open questions

None. F8 already implemented the entire scope of F9 (sidebar navigation, placeholder pages, root redirect). The F8 sprint was approved with all checks passing. This feature is a verification-only pass — no new code is expected.
