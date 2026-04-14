# F26 Plan

## Acceptance criteria

- [ ] Search input finds users by email/user identity and by device identity
- [ ] Search results show identity, event count, and last seen
- [ ] Clicking a user opens their profile detail
- [ ] Profile shows identity cluster (user identity + all device identities)
- [ ] Profile shows first seen and last seen timestamps
- [ ] Event timeline shows all events in chronological order
- [ ] Timeline includes events from all linked devices
- [ ] Each event shows timestamp, event name, properties, and source device
- [ ] "Load more" works for users with many events

## Dependencies

Completed features this builds on:
- **F7** (Navigation and Page Structure) — `src/components/sidebar.tsx`, `src/app/users/page.tsx` placeholder
- **F24** (User Search API) — `src/app/api/users/route.ts` (GET /api/users?query=)
- **F25** (User Profile Detail API) — `src/app/api/users/[userId]/route.ts` (GET /api/users/:userId)

Exact files that will be imported or extended:
- `src/lib/types/api.ts` — imports `UserSearchResponse`, `UserSummary`, `UserProfileDetail`, `ResolvedEvent`
- `src/lib/types/domain.ts` — imports `PropertyValue`
- `src/lib/constants.ts` — imports `DEFAULT_PAGE_SIZE`
- `src/app/events/page.tsx` — reference for styling patterns (`formatTimestamp`, `eventBadgeColor`, `truncateProperties`, `getIdentityDisplay`)

## Files to create or modify

- MODIFY `src/app/users/page.tsx` — replace placeholder with full Users search page (client component)
- CREATE `src/app/users/[userId]/page.tsx` — user profile detail page with identity cluster and event timeline
- CREATE `src/components/users/user-search.tsx` — search input and results list component
- CREATE `src/components/users/user-timeline.tsx` — event timeline component with load-more pagination
- CREATE `src/components/users/user-search.test.ts` — unit tests for pure helper functions (formatLastSeen, etc.)
- CREATE `src/components/users/user-timeline.test.ts` — unit tests for pure helper functions in timeline

## Implementation order

1. **Create `src/components/users/user-search.tsx`** — Build the search input component with debounced query, loading/empty/error states, and results list rendering `UserSummary` items. Each result is a clickable link to `/users/{userId}` (or `/users/device:{deviceId}` for anonymous users). Display identity, event count, and last-seen date.

2. **Modify `src/app/users/page.tsx`** — Convert from placeholder to `"use client"` component that renders the page header ("Users" h1, subtitle) and mounts the `UserSearch` component. Follow existing page patterns (p-8 padding, max-w container, consistent header structure).

3. **Create `src/components/users/user-timeline.tsx`** — Build the event timeline component that receives a userId, fetches profile detail from `GET /api/users/:userId`, and renders:
   - Identity cluster section (user identity + device identity pills/badges)
   - Metadata section (first seen, last seen, total event count)
   - Chronological event list with connecting timeline elements: each event shows timestamp, event name badge, source device, and properties
   - "Load more" button that fetches the next page of events (offset-based pagination)
   - Loading, empty, and error states

4. **Create `src/app/users/[userId]/page.tsx`** — Profile detail page that reads the `userId` param and mounts the `UserTimeline` component. Includes a back link to the search page.

5. **Create `src/components/users/user-search.test.ts`** — Unit tests for any exported pure helper functions from user-search (e.g., formatting last-seen dates, building display labels).

6. **Create `src/components/users/user-timeline.test.ts`** — Unit tests for any exported pure helper functions from user-timeline (e.g., formatting timestamps, identity display logic).

## Sprint contract

- [ ] Test suite → 0 failures (`pnpm test`)
- [ ] Linter → exit 0 (`pnpm lint`)
- [ ] Type check → exit 0 (`pnpm typecheck`)
- [ ] Build → exit 0 (`pnpm build`)
- [ ] File `src/app/users/page.tsx` exists and contains `"use client"` and renders a search input
- [ ] File `src/app/users/[userId]/page.tsx` exists and is a valid page component
- [ ] File `src/components/users/user-search.tsx` exists
- [ ] File `src/components/users/user-timeline.tsx` exists
- [ ] HTTP check: GET `http://localhost:3000/users` contains `data-testid="page-users"`
- [ ] HTTP check: GET `http://localhost:3000/users` contains an `<input` element for search
- [ ] HTTP check: GET `http://localhost:3000/users/test-user` returns a page (not 404) and contains identity cluster rendering

## Risks and open questions

1. **Anonymous user profile routing:** The search API returns `userId: null` for permanently anonymous users (device-only). The profile detail API requires a userId in the path. The UI must handle this — anonymous users could link to a `/users/device:{deviceId}` route, but the current `GET /api/users/:userId` only looks up by userId. The implementation may need to either: (a) treat the path param as flexible (try userId first, fall back to deviceId lookup), or (b) disable profile navigation for anonymous users. The spec says "Clicking a user navigates to their profile detail" which implies all search results should be navigable. The safest approach is to route anonymous users with their deviceId and have the profile page handle both cases, but this may require a minor API adaptation or a client-side workaround.

2. **Event timeline source device:** The spec requires "which device the event came from" on each timeline event. The `ResolvedEvent` type includes `deviceId` which serves this purpose — but for events ingested with only a `userId` (no device), `deviceId` will be null. The UI should handle this gracefully (e.g., show "Direct" or omit the device label).
