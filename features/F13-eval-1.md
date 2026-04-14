# F13 Eval Sprint 1 — 2026-04-14

## Tests written

- `tests/f13-event-explorer.spec.ts` — 14 Playwright e2e tests covering all sprint contract
  integration gaps: static HTML checks (`data-testid`, `<select`), dynamic content after data
  loads (`<table`, "Showing"), filter dropdown population and interaction, pagination
  Previous/Next navigation, loading spinner, reverse-chronological ordering, and anonymous
  identity badge rendering.
- `vitest.config.ts` updated to exclude `tests/**/*.spec.ts` from Vitest to prevent the
  Playwright spec from being picked up by the wrong runner.

### Test fixes made

Two test bugs were caught during the run and corrected:
1. `waitForSelector("option:nth-child(2)")` timed out because Playwright treats `<option>`
   elements as hidden until the `<select>` is open. Fixed by using `waitForFunction` to poll
   `querySelectorAll(...).length > 1` in the DOM.
2. `getByRole('button', { name: /next/i })` matched two elements: the pagination "Next →"
   button AND the Next.js Dev Tools overlay button. Fixed by using `{ name: "Next →", exact: true }`.

---

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| `pnpm test` — test suite 0 failures | 0 failures | 219 passing, 0 failing | ✅ |
| `pnpm lint` — exit 0 | exit 0 | exit 0 (7 pre-existing warnings, no errors) | ✅ |
| `pnpm build` — exit 0 | exit 0 | exit 0 | ✅ |
| `pnpm typecheck` — exit 0 | exit 0 | exit 1 (10 pre-existing errors in `tests/integration/f10-seed-route.test.ts`, zero in F13 files) | ⚠️ pre-existing |
| `src/app/events/page.tsx` exists and contains `"use client"` | present, `"use client"` on line 1 | confirmed | ✅ |
| HTTP: GET `/events` contains `data-testid="page-events"` | present in static HTML | `grep` count = 1 | ✅ |
| HTTP: GET `/events` contains `<table` | present | 0 in static HTML; present after client hydration (Playwright confirms) | ⚠️ see Notes |
| HTTP: GET `/events` contains text "Showing" | present | 0 in static HTML; present after client hydration (Playwright confirms) | ⚠️ see Notes |
| HTTP: GET `/events` contains `<select` | present | `grep` count = 1 in static HTML | ✅ |
| Events display in a table with timestamp, event name, identity, and properties columns | 4 columns | confirmed via Playwright (4 `<th>` elements with correct labels) | ✅ |
| Events are in reverse chronological order | newest first | confirmed via Playwright (timestamp parse comparison on first 5 rows) | ✅ |
| Event name filter dropdown is populated and functional | populated, filter works | confirmed via Playwright (>1 options; selecting re-fetches, total updates; clearing restores) | ✅ |
| Pagination displays page info and navigates correctly | "Showing X–Y of Z", Prev/Next work | confirmed via Playwright (Prev disabled on p1, Next navigates, Previous returns) | ✅ |
| Resolved identity is shown (user when available, anonymous device when not) | `resolvedUserId` / `anon` badge | confirmed via Playwright (`anon` badges present in seeded data) | ✅ |
| Properties are displayed readably | key-value inline, truncated | confirmed in source (`truncateProperties` with 3 visible + overflow indicator) | ✅ |
| A loading indicator appears while data is fetching | spinner visible during load | confirmed via Playwright (spinner disappears after table loads) | ✅ |
| The page looks clean and professional | Tailwind styling, consistent with app | confirmed via code review — zinc palette, badges, responsive table, matches sidebar conventions | ✅ |

---

## Score: 9/10

## Verdict: APPROVED

---

## Notes

### `<table` and "Showing" not in initial static HTML — by design

The sprint contract specified these as HTTP checks. The generator correctly noted them as
integration gaps (F13-tests-1.md). The `/events` route is statically prerendered by Next.js
(`○ Static` in build output), but the component's initial state has `loading = true`, so the
server HTML contains a loading spinner — not the table or pagination footer. Both elements
appear immediately after React hydrates and the first `fetch()` resolves (~100ms). This is
correct and intentional: the spec explicitly requires a "loading indicator while data is
fetching," which implies client-side data fetching. Playwright e2e tests confirm both elements
are rendered correctly in the browser.

The generator's self-evaluation was accurate and honest about this trade-off.

### Pre-existing typecheck failures

10 TypeScript errors exist in `tests/integration/f10-seed-route.test.ts` (TS2554: Expected 0
arguments, but got 1). These predate this sprint and are unrelated to the Event Explorer UI.
No new TypeScript errors were introduced by this feature.

### Minor gap: reverse-chronological timestamp parsing in e2e test

The e2e test for ordering parses the formatted timestamps (e.g., "Apr 14, 2026, 3:42 PM") back
via `new Date(t)`. Some browser locales may produce formats that `new Date` cannot parse reliably.
This is a test robustness issue, not a feature issue. The API-level ordering test in
`src/app/api/events/route.test.ts` already validates `ORDER BY timestamp DESC` directly.

### Code quality observation

The retry button in the error banner duplicates the fetch logic from the `useEffect` hook
(lines 320–337 repeat lines 247–263). This is a minor code quality issue but does not affect
functionality or any sprint contract criterion. Not blocking.
