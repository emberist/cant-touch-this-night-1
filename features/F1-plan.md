# F1 Plan

## Acceptance criteria

- [ ] All domain object contracts are defined with strict typing (no loose or untyped fields)
- [ ] All API request/response contracts are defined
- [ ] Contracts are referenceable by other parts of the system
- [ ] The application still builds and starts without errors

## Dependencies

No completed features required — F1 is a foundational task with no upstream dependencies.

No existing source files to import or extend (only `src/app/layout.tsx`, `src/app/page.tsx`, and `src/app/globals.css` exist).

## Files to create or modify

- CREATE `src/lib/types/domain.ts` — Event, IdentityMapping, UserProfile domain object types
- CREATE `src/lib/types/api.ts` — All API request/response contracts (ingestion, event query, trends, funnels, user search, user profile detail)
- CREATE `src/lib/types/index.ts` — Barrel re-export for clean imports (`@/lib/types`)

## Implementation order

1. **Create `src/lib/types/domain.ts`** — Define the three core domain object types:
   - `Event` — `id: string`, `eventName: string`, `deviceId: string | null`, `userId: string | null`, `properties: Record<string, string | number | boolean>`, `timestamp: string` (ISO 8601)
   - `IdentityMapping` — `deviceId: string`, `userId: string`, `createdAt: string` (ISO 8601)
   - `UserProfile` — `userId: string`, `deviceIds: string[]`, `firstSeen: string`, `lastSeen: string`, `eventCount: number`
   - Also define `PropertyValue` as `string | number | boolean` for reuse

2. **Create `src/lib/types/api.ts`** — Define all API request/response shapes:
   - **Event ingestion:** `EventIngestionRequest` (`eventName`, optional `deviceId`, optional `userId`, optional `timestamp`, optional `properties`), `EventIngestionResponse` (`id`), `ApiErrorResponse` (`error: string`)
   - **Event query:** `EventQueryParams` (`eventName?`, `limit?`, `offset?`), `EventQueryResponse` (`events: ResolvedEvent[]`, `total: number`), `ResolvedEvent` (extends Event fields with `resolvedUserId: string | null`)
   - **Distinct event names:** `EventNamesResponse` (`names: string[]`)
   - **Property metadata:** `PropertyMeta` (`key: string`, `type: "string" | "number"`), `PropertyMetaResponse` (`properties: PropertyMeta[]`)
   - **Trends query:** `TrendsMeasure` union type (`"total_events" | "unique_users" | "sum" | "average" | "min" | "max"`), `TrendsGranularity` (`"daily" | "weekly"`), `TrendsQueryParams` (`eventName`, `measure?`, `startDate?`, `endDate?`, `granularity?`, `breakdownBy?`, `property?`), `TrendsDataPoint` (`date: string`, `value: number`), `TrendsSeries` (`name: string`, `data: TrendsDataPoint[]`), `TrendsResponse` (`series: TrendsSeries[]`)
   - **Funnel query:** `FunnelRequest` (`steps: string[]` (2–5 items), `startDate`, `endDate`), `FunnelStep` (`stepNumber: number`, `eventName: string`, `count: number`, `conversionFromPrevious: number`, `conversionFromFirst: number`), `FunnelResponse` (`steps: FunnelStep[]`, `overallConversion: number`)
   - **User search:** `UserSearchParams` (`query: string`), `UserSummary` (`userId: string | null`, `deviceId: string | null`, `eventCount: number`, `lastSeen: string`), `UserSearchResponse` (`users: UserSummary[]`)
   - **User profile detail:** `UserProfileDetail` (extends `UserProfile` with `events: ResolvedEvent[]`, `eventsTotal: number`), `UserProfileParams` (`limit?`, `offset?`)

3. **Create `src/lib/types/index.ts`** — Barrel file re-exporting everything from `domain.ts` and `api.ts`.

## Sprint contract

- [ ] Type check → `pnpm typecheck` exits 0
- [ ] Lint check → `pnpm lint` exits 0
- [ ] Build check → `pnpm build` exits 0
- [ ] File `src/lib/types/domain.ts` exists and exports `Event`, `IdentityMapping`, `UserProfile`
- [ ] File `src/lib/types/api.ts` exists and exports `EventIngestionRequest`, `EventIngestionResponse`, `ApiErrorResponse`, `EventQueryParams`, `EventQueryResponse`, `ResolvedEvent`, `EventNamesResponse`, `TrendsQueryParams`, `TrendsResponse`, `TrendsSeries`, `TrendsDataPoint`, `TrendsMeasure`, `TrendsGranularity`, `FunnelRequest`, `FunnelResponse`, `FunnelStep`, `UserSearchParams`, `UserSearchResponse`, `UserSummary`, `UserProfileDetail`, `UserProfileParams`, `PropertyMeta`, `PropertyMetaResponse`
- [ ] File `src/lib/types/index.ts` exists and re-exports from `domain` and `api`
- [ ] All domain types use strict typing — no `any`, no `unknown` on public fields, no index signatures except `properties: Record<string, string | number | boolean>`

## Risks and open questions

None. The task is pure type definitions with no runtime behavior or ambiguity. The shapes are fully specified by the Task 2 section of the spec.
