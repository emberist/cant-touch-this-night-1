# F28 Plan

## Acceptance criteria

- [ ] Consistent color palette across all pages
- [ ] Clear typography hierarchy (headings, body, labels)
- [ ] Charts use a consistent, readable color palette
- [ ] Chart labels are formatted and readable
- [ ] All interactive elements have hover and focus states
- [ ] Spacing is consistent across pages
- [ ] The application looks professional and cohesive

## Dependencies

No `features/F*-done` sentinel files exist, but the codebase shows all prerequisite UI pages (Event Explorer, Insights, Funnels, Users) are already built and functional. This task modifies them.

Key files that will be imported or extended:

- `src/app/globals.css` — Tailwind v4 theme tokens, base styles
- `src/app/layout.tsx` — root layout (sidebar + main area)
- `src/components/sidebar.tsx` — navigation sidebar
- `src/app/events/page.tsx` — Event Explorer page (contains duplicated EVENT_COLORS, badge helper)
- `src/app/insights/page.tsx` — Insights page (contains duplicated ControlLabel, date helpers)
- `src/app/funnels/page.tsx` — Funnels page (contains duplicated ControlLabel, date helpers)
- `src/app/users/page.tsx` — Users page
- `src/app/users/[userId]/page.tsx` — User profile page
- `src/components/insights/trends-chart.tsx` — chart component (contains CHART_COLORS)
- `src/components/funnels/funnel-chart.tsx` — funnel visualization (contains separate BAR_COLORS)
- `src/components/users/user-search.tsx` — user search component
- `src/components/users/user-timeline.tsx` — user timeline (contains duplicated EVENT_COLORS)
- `src/components/ui/empty-state.tsx` — empty state component
- `src/components/ui/error-banner.tsx` — error banner component
- `src/components/ui/loading-spinner.tsx` — loading spinner component
- `src/app/error.tsx` — global error boundary

## Files to create or modify

- CREATE `src/lib/colors.ts` — shared color constants: event badge class map, chart hex palette, funnel step palette
- CREATE `src/components/ui/control-label.tsx` — shared ControlLabel component (currently duplicated)
- MODIFY `src/app/globals.css` — add design tokens via `@theme inline` (primary/accent colors, consistent focus ring, semantic colors), add utility classes for common card/button patterns
- MODIFY `src/app/layout.tsx` — minor: ensure font-family from Geist is applied via theme vars, not the `Arial, Helvetica` fallback in `body`
- MODIFY `src/components/sidebar.tsx` — add SVG nav icons for each section, refine active state styling with accent color
- MODIFY `src/app/events/page.tsx` — import shared EVENT_COLORS from `src/lib/colors.ts`, remove local duplicate, apply consistent focus ring token
- MODIFY `src/app/insights/page.tsx` — import shared ControlLabel from new component, remove local duplicate, apply consistent focus ring token
- MODIFY `src/app/funnels/page.tsx` — import shared ControlLabel from new component, remove local duplicate, apply consistent focus ring token
- MODIFY `src/components/insights/trends-chart.tsx` — import CHART_COLORS from `src/lib/colors.ts`, remove local duplicate
- MODIFY `src/components/funnels/funnel-chart.tsx` — import funnel palette from `src/lib/colors.ts`, remove local BAR_COLORS
- MODIFY `src/components/users/user-timeline.tsx` — import shared EVENT_COLORS from `src/lib/colors.ts`, remove local duplicate
- MODIFY `src/components/ui/empty-state.tsx` — add subtle icon/illustration, refine typography
- MODIFY `src/components/ui/error-banner.tsx` — ensure hover/focus on retry button is explicit
- MODIFY `src/components/ui/loading-spinner.tsx` — use accent color for spinner

## Implementation order

1. **Create `src/lib/colors.ts`** — extract and centralize all color constants:
   - `EVENT_BADGE_COLORS` map (from events/page.tsx and users/user-timeline.tsx)
   - `CHART_COLORS` hex array (from trends-chart.tsx)
   - `FUNNEL_STEP_COLORS` (from funnel-chart.tsx)
   - `eventBadgeColor()` helper function

2. **Create `src/components/ui/control-label.tsx`** — extract the duplicated ControlLabel component from insights/page.tsx and funnels/page.tsx into a shared location.

3. **Modify `src/app/globals.css`** — enhance the Tailwind v4 `@theme inline` block with design tokens:
   - Primary accent color (indigo-600 / indigo-400 dark)
   - Consistent focus ring color variable
   - Card border/bg tokens
   - Ensure `body` font-family references the Geist variable, not the Arial fallback
   - Add a subtle scrollbar styling

4. **Modify `src/app/layout.tsx`** — remove the Arial fallback from `body` in globals.css (step 3) so Geist font takes effect properly; ensure `antialiased` is applied.

5. **Modify `src/components/sidebar.tsx`** — add inline SVG icons for each navigation item (Activity icon for Event Explorer, TrendingUp for Insights, Filter/Funnel for Funnels, Users for Users). Refine active state to use the accent color. Add subtle brand styling to MiniPanel title.

6. **Modify `src/app/events/page.tsx`** — replace local `EVENT_COLORS`, `FALLBACK_COLOR`, and `eventBadgeColor` with imports from `src/lib/colors.ts`. Ensure select, buttons use consistent focus ring token.

7. **Modify `src/app/insights/page.tsx`** — replace local `ControlLabel` with import from `src/components/ui/control-label.tsx`. Ensure all interactive elements use consistent focus ring token.

8. **Modify `src/app/funnels/page.tsx`** — replace local `ControlLabel` with import from `src/components/ui/control-label.tsx`. Ensure all interactive elements use consistent focus ring token.

9. **Modify `src/components/insights/trends-chart.tsx`** — import `CHART_COLORS` from `src/lib/colors.ts`, remove local definition.

10. **Modify `src/components/funnels/funnel-chart.tsx`** — import funnel step colors from `src/lib/colors.ts`, remove local `BAR_COLORS`.

11. **Modify `src/components/users/user-timeline.tsx`** — replace local `EVENT_COLORS`, `FALLBACK_COLOR`, and `eventBadgeColor` with imports from `src/lib/colors.ts`.

12. **Modify `src/components/ui/empty-state.tsx`** — add a subtle empty-state icon (a small SVG illustration), refine spacing, ensure typography consistency.

13. **Modify `src/components/ui/error-banner.tsx`** — ensure retry button has explicit hover/focus styling consistent with the design system.

14. **Modify `src/components/ui/loading-spinner.tsx`** — use accent/primary color for the spinner active segment.

## Sprint contract

- [ ] Type check: `bun run typecheck` exits 0
- [ ] Lint check: `bun run lint` exits 0
- [ ] Build check: `bun run build` exits 0
- [ ] Test check: `bun run test` exits 0 failures
- [ ] File `src/lib/colors.ts` exists and exports `EVENT_BADGE_COLORS`, `CHART_COLORS`, `eventBadgeColor`
- [ ] File `src/components/ui/control-label.tsx` exists and exports a `ControlLabel` component
- [ ] File `src/app/events/page.tsx` imports from `@/lib/colors` (no local EVENT_COLORS definition)
- [ ] File `src/components/users/user-timeline.tsx` imports from `@/lib/colors` (no local EVENT_COLORS definition)
- [ ] File `src/components/insights/trends-chart.tsx` imports `CHART_COLORS` from `@/lib/colors` (no local CHART_COLORS definition)
- [ ] File `src/app/insights/page.tsx` imports `ControlLabel` from `@/components/ui/control-label` (no local ControlLabel definition)
- [ ] File `src/app/funnels/page.tsx` imports `ControlLabel` from `@/components/ui/control-label` (no local ControlLabel definition)
- [ ] HTTP check: start dev server, GET `http://localhost:3000/events` → response contains `data-testid="page-events"`
- [ ] HTTP check: start dev server, GET `http://localhost:3000/insights` → response contains `data-testid="page-insights"`
- [ ] HTTP check: start dev server, GET `http://localhost:3000/funnels` → response contains `data-testid="page-funnels"`
- [ ] HTTP check: start dev server, GET `http://localhost:3000/users` → response contains `data-testid="page-users"`

## Risks and open questions

- **Funnel bar colors use Tailwind classes (`bg-indigo-500`) while chart colors use hex (`#6366f1`)**: These serve different rendering contexts (CSS classes vs. Recharts props), so both representations need to be maintained in `src/lib/colors.ts`. This is a deliberate dual representation, not an inconsistency.
- **Max-width variation across pages** (`1400px` events, `1200px` insights, `900px` funnels, `max-w-3xl` users): These reflect content-appropriate widths (wide table vs. narrow funnel). The plan preserves these intentional differences rather than forcing uniformity.
- **Dark mode**: All changes must preserve existing `dark:` variant support. Every new token or class must have a dark mode counterpart.
