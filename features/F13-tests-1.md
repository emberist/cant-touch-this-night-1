# F13 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/unit/f13-event-explorer-ui.test.ts` — covers the `"use client"` directive check and all four pure-logic helpers that must be exported from `src/app/events/page.tsx`: `formatTimestamp`, `formatPageInfo`, `truncateProperties`, `getIdentityDisplay`

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| File `src/app/events/page.tsx` contains `"use client"` | f13-event-explorer-ui.test.ts | `contains the "use client" directive as the first meaningful line` |
| `formatTimestamp` returns a string | f13-event-explorer-ui.test.ts | `returns a string for a valid ISO timestamp` |
| `formatTimestamp` returns non-empty string | f13-event-explorer-ui.test.ts | `returns a non-empty string` |
| `formatTimestamp` formats (not raw ISO pass-through) | f13-event-explorer-ui.test.ts | `does not return the raw ISO string (must be formatted, not just passed through)` |
| `formatTimestamp` output contains the year | f13-event-explorer-ui.test.ts | `output contains the year (2026) from the input` |
| `formatTimestamp` does not throw for valid input | f13-event-explorer-ui.test.ts | `does not throw for a valid ISO timestamp` |
| `formatTimestamp` does not throw for a second valid input | f13-event-explorer-ui.test.ts | `does not throw for a different valid ISO timestamp` |
| `formatTimestamp` produces different output for different timestamps | f13-event-explorer-ui.test.ts | `returns different output for two timestamps in the same year` |
| `formatPageInfo` output contains "Showing" | f13-event-explorer-ui.test.ts | `output contains the word "Showing"` |
| `formatPageInfo` start=1 on first page | f13-event-explorer-ui.test.ts | `first page: start index is 1 when offset is 0` |
| `formatPageInfo` end=limit on first page (total > limit) | f13-event-explorer-ui.test.ts | `first page: end index equals limit when total > limit` |
| `formatPageInfo` total appears in output | f13-event-explorer-ui.test.ts | `first page: total appears in the output` |
| `formatPageInfo` start=offset+1 on mid-page | f13-event-explorer-ui.test.ts | `second page: start index is offset + 1` |
| `formatPageInfo` end=offset+limit on mid-page | f13-event-explorer-ui.test.ts | `second page: end index is offset + limit` |
| `formatPageInfo` end capped at total (partial last page) | f13-event-explorer-ui.test.ts | `last partial page: end is capped at total, not offset + limit` |
| `formatPageInfo` total shown on partial last page | f13-event-explorer-ui.test.ts | `last partial page: total (30) appears in the output` |
| `formatPageInfo` does not throw when total=0 | f13-event-explorer-ui.test.ts | `does not throw when total is 0` |
| `formatPageInfo` returns string when total=0 | f13-event-explorer-ui.test.ts | `returns a string when total is 0` |
| `formatPageInfo` different output per page | f13-event-explorer-ui.test.ts | `produces different output for page 1 vs page 2` |
| `truncateProperties` returns all + overflow=0 when count < maxVisible | f13-event-explorer-ui.test.ts | `returns all entries and overflow=0 when count is below maxVisible` |
| `truncateProperties` caps at maxVisible | f13-event-explorer-ui.test.ts | `returns exactly maxVisible entries when count exceeds maxVisible` |
| `truncateProperties` correct overflowCount | f13-event-explorer-ui.test.ts | `overflow count equals the number of hidden entries` |
| `truncateProperties` empty object | f13-event-explorer-ui.test.ts | `returns empty entries and overflow=0 for an empty properties object` |
| `truncateProperties` exactly maxVisible entries | f13-event-explorer-ui.test.ts | `returns all entries and overflow=0 when count equals maxVisible exactly` |
| `truncateProperties` entries are key-value tuples | f13-event-explorer-ui.test.ts | `entries are key-value pairs (2-element tuples)` |
| `truncateProperties` all keys present when under limit | f13-event-explorer-ui.test.ts | `all keys from the input appear in entries when count ≤ maxVisible` |
| `getIdentityDisplay` label=resolvedUserId when resolved | f13-event-explorer-ui.test.ts | `returns the resolvedUserId as the label when a resolved user is available` |
| `getIdentityDisplay` isAnonymous=false when resolved | f13-event-explorer-ui.test.ts | `returns isAnonymous=false when a resolved user is available` |
| `getIdentityDisplay` label=deviceId when resolvedUserId=null | f13-event-explorer-ui.test.ts | `returns the deviceId as the label when resolvedUserId is null` |
| `getIdentityDisplay` isAnonymous=true when resolvedUserId=null | f13-event-explorer-ui.test.ts | `returns isAnonymous=true when resolvedUserId is null` |
| `getIdentityDisplay` prefers resolved over device | f13-event-explorer-ui.test.ts | `prefers resolvedUserId over deviceId for the label` |
| `getIdentityDisplay` both null does not throw | f13-event-explorer-ui.test.ts | `handles both null (fully anonymous — no device) without throwing` |
| `getIdentityDisplay` isAnonymous=true when both null | f13-event-explorer-ui.test.ts | `returns isAnonymous=true when both identifiers are null` |
| `getIdentityDisplay` label is always a string | f13-event-explorer-ui.test.ts | `returns a string label regardless of input combination` |

## Required named exports from `src/app/events/page.tsx`

The generator MUST export the following named functions from the events page in addition to the default component export:

```typescript
export function formatTimestamp(isoString: string): string
export function formatPageInfo(offset: number, limit: number, total: number): string
export function truncateProperties(
  properties: Record<string, PropertyValue>,
  maxVisible: number
): { entries: Array<[string, PropertyValue]>; overflowCount: number }
export function getIdentityDisplay(
  resolvedUserId: string | null,
  deviceId: string | null
): { label: string; isAnonymous: boolean }
```

`PropertyValue` is imported from `@/lib/types/domain`.

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: GET `/events` contains `data-testid="page-events"`** — requires a running Next.js server; the attribute lives in JSX markup that is not testable in a Node unit environment
- **HTTP check: GET `/events` contains `<table`** — requires a running server to render the React component to HTML
- **HTTP check: GET `/events` contains text "Showing"** — the "Showing" text is injected into the DOM by the client component after a data fetch; server-side rendering of a client component returns minimal HTML (no data); an HTTP smoke test hitting the running server via browser/playwright is the only reliable verification
- **HTTP check: GET `/events` contains `<select`** — same reason: the filter dropdown is rendered client-side after mount
- **`pnpm typecheck` exits 0** — TypeScript compile check; not a unit test concern
- **`pnpm lint` exits 0** — Biome linting; not a unit test concern
- **`pnpm build` exits 0** — Next.js build; not a unit test concern
- **Events display in reverse chronological order** — correctness of the API is already verified in `src/app/api/events/route.test.ts`; the UI passes the `ORDER BY timestamp DESC` order through and does not re-sort client-side
- **Event name filter dropdown is populated and functional** — dropdown population and filtering trigger `useEffect`/state changes that are untestable in Node; requires browser automation
- **Pagination navigates correctly (Previous/Next buttons)** — button click → offset state change → re-fetch; requires browser automation
- **Loading indicator appears while data is fetching** — requires browser automation to observe the transition state
