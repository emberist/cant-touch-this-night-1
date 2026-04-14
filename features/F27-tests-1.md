# F27 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/components/ui/loading-spinner.test.tsx` — default export, animate-spin element, default label, custom label prop
- `src/components/ui/empty-state.test.tsx` — default export, required title, optional description, optional action node, minimal props
- `src/components/ui/error-banner.test.tsx` — default export, message rendering, Retry button present/absent based on onRetry
- `src/app/error.test.tsx` — "use client" directive, default export, non-blank output, no raw error/stack in HTML
- `tests/unit/f27-shared-ui-usage.test.ts` — all four shared files exist on disk; all modified pages/components import from `@/components/ui/*`; all fetch paths include `res.ok` check

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `src/components/ui/loading-spinner.tsx` exists and exports a default component | `loading-spinner.test.tsx` | "exports a default function component" |
| Loading indicator renders visual spinner | `loading-spinner.test.tsx` | "renders an element with the animate-spin class" |
| Loading indicator shows a label | `loading-spinner.test.tsx` | 'renders text containing "loading" when no label prop is supplied' |
| Loading indicator supports custom label | `loading-spinner.test.tsx` | "renders the custom label text when a label prop is provided" |
| `src/components/ui/empty-state.tsx` exists and exports a default component | `empty-state.test.tsx` | "exports a default function component" |
| EmptyState renders required title | `empty-state.test.tsx` | "renders the required title string" |
| EmptyState renders optional description | `empty-state.test.tsx` | "renders the description text when provided" |
| EmptyState renders optional action node | `empty-state.test.tsx` | "renders the action node when provided" |
| `src/components/ui/error-banner.tsx` exists and exports a default component | `error-banner.test.tsx` | "exports a default function component" |
| ErrorBanner renders error message | `error-banner.test.tsx` | "renders the error message string" |
| Error states include retry option when applicable | `error-banner.test.tsx` | 'renders a "Retry" button when onRetry is provided' |
| No retry shown when onRetry absent | `error-banner.test.tsx` | 'does NOT render a "Retry" button when onRetry is omitted' |
| `src/app/error.tsx` exists and exports a default component | `error.test.tsx` | "exports a default function component" |
| error.tsx has "use client" directive | `error.test.tsx` | 'contains a "use client" directive' |
| No blank pages in any state | `error.test.tsx` | "renders non-empty HTML (no blank page)" |
| No raw error dumps | `error.test.tsx` | "does not expose the raw error message in the HTML output" |
| All four shared files exist on disk | `f27-shared-ui-usage.test.ts` | "src/components/ui/loading-spinner.tsx is present on disk" (+ 3 more) |
| Events page uses shared components | `f27-shared-ui-usage.test.ts` | "imports from @/components/ui" + "references LoadingSpinner/EmptyState/ErrorBanner" |
| Events page checks res.ok | `f27-shared-ui-usage.test.ts` | "checks res.ok before calling .json() on fetch responses" |
| Insights page uses shared components | `f27-shared-ui-usage.test.ts` | "imports from @/components/ui" + "references EmptyState/ErrorBanner" |
| Insights page checks res.ok | `f27-shared-ui-usage.test.ts` | "checks res.ok before calling .json() on fetch responses" |
| Funnels page uses shared components | `f27-shared-ui-usage.test.ts` | "imports from @/components/ui" + "references LoadingSpinner/EmptyState/ErrorBanner" |
| Funnels page checks res.ok | `f27-shared-ui-usage.test.ts` | "checks res.ok before calling .json() on fetch response" |
| user-search uses shared components | `f27-shared-ui-usage.test.ts` | "imports from @/components/ui" + "references LoadingSpinner/ErrorBanner" |
| user-search checks res.ok | `f27-shared-ui-usage.test.ts` | "checks res.ok before calling .json() on fetch response" |
| user-timeline uses shared components | `f27-shared-ui-usage.test.ts` | "imports from @/components/ui" + "references LoadingSpinner/ErrorBanner" |
| TrendsChart uses shared LoadingSpinner | `f27-shared-ui-usage.test.ts` | "imports LoadingSpinner from @/components/ui/loading-spinner" |
| FunnelChart uses shared EmptyState | `f27-shared-ui-usage.test.ts` | "imports EmptyState from @/components/ui/empty-state" |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- `GET http://localhost:3000/events` contains `data-testid="page-events"` — requires a running server; SSR rendering of a "use client" page with useEffect-driven data fetching cannot be meaningfully tested via `renderToStaticMarkup` alone
- `GET http://localhost:3000/insights` contains `data-testid="page-insights"` — same reason
- `GET http://localhost:3000/funnels` contains `data-testid="page-funnels"` — same reason
- `GET http://localhost:3000/users` contains `data-testid="page-users"` — same reason
- Loading indicator visible while data is fetching — requires browser or jsdom with async fetch simulation; Vitest is configured for the `node` environment (no jsdom)
- Empty state shown when database is empty — requires a running application with an empty database; not unit-testable
- `pnpm typecheck` exits 0 — type correctness verified at build time, not a unit test concern
- `pnpm build` exits 0 — build correctness verified at build time
- `pnpm lint` exits 0 — linting correctness verified at lint time
- Retry option triggers a re-fetch — requires browser event simulation (onClick); `renderToStaticMarkup` produces static HTML with no event handling

## Notes for the generator

- **Test environment is `node`** (not `jsdom` — see `vitest.config.ts`). All tests use `renderToStaticMarkup` from `react-dom/server` for component rendering, consistent with the existing `page.test.tsx` pattern.
- **Import paths for shared components** are checked with `/@\/components\/ui\//` regex — this matches both individual imports (`@/components/ui/loading-spinner`) and potential barrel imports (`@/components/ui/index`). If you use a barrel export, ensure it re-exports from a path containing the subdirectory so the regex matches.
- **`res.ok` check requirement**: The plan adds `res.ok` guards to 9 fetch calls across 4 files. The file-content test checks `content.includes("res.ok")` — at least one `res.ok` check per file must be present.
- **`user-search.tsx` inline sub-components**: The existing file declares inline `LoadingSpinner`, `EmptyState`, `InitialState`, and `ErrorState` functions. After F27, these should be removed and replaced with imports from shared components. The tests check for `@/components/ui/` import paths to verify the migration.
