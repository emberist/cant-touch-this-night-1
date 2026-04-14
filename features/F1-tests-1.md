# F1 Tests Sprint 1 — 2026-04-14

## Test framework

The project has **no unit test runner** (no Vitest, no Jest). The only test
infrastructure present is `@playwright/test` (browser e2e).

F1 is a pure TypeScript type-definition sprint with zero runtime behaviour.
The appropriate "unit test" mechanism is TypeScript's own type checker:
**compile-time assertions using the `satisfies` operator**.

Test files are included in `tsconfig.json`'s `include` glob (`**/*.ts`) and
resolved with the `@/*` path alias (`./src/*`). They will produce TypeScript
errors — and cause `pnpm typecheck` to exit non-zero — until the
implementation files exist with the correct shapes.

**Test runner command:** `pnpm typecheck`

---

## Test files written

| File | Criteria covered |
|------|-----------------|
| `tests/unit/f1-domain-types.ts` | Domain object shapes: `Event`, `IdentityMapping`, `UserProfile`, `PropertyValue` field types and nullability |
| `tests/unit/f1-api-types.ts` | All API request/response contract shapes: ingestion, event query, trends, funnels, user search, user profile |
| `tests/unit/f1-barrel-exports.ts` | Barrel re-exports — every type reachable from `@/lib/types` |

---

## Sprint contract criteria covered

| Criterion | Test file | Test / assertion |
|-----------|-----------|-----------------|
| `domain.ts` exports `Event` | `f1-domain-types.ts` | `_fullEvent satisfies Event` — compile error if type missing |
| `domain.ts` exports `IdentityMapping` | `f1-domain-types.ts` | `_mapping satisfies IdentityMapping` |
| `domain.ts` exports `UserProfile` | `f1-domain-types.ts` | `_profile satisfies UserProfile` |
| `domain.ts` exports `PropertyValue` | `f1-domain-types.ts` | `const _propString: PropertyValue = "hello"` etc. |
| `Event.id` is `string` | `f1-domain-types.ts` | `const _eventIdIsString: string = _fullEvent.id` |
| `Event.deviceId` is `string \| null` (not undefined) | `f1-domain-types.ts` | `_anonymousEvent` with `userId: null` satisfies `Event` |
| `Event.userId` is `string \| null` | `f1-domain-types.ts` | `_userOnlyEvent` with `deviceId: null` satisfies `Event` |
| `Event.properties` is `Record<string, string \| number \| boolean>` | `f1-domain-types.ts` | `_propsAcceptsAllPrimitives` with mixed value types |
| `Event.timestamp` is `string` | `f1-domain-types.ts` | `const _timestampIsString: string = _fullEvent.timestamp` |
| `IdentityMapping` fields are all non-nullable strings | `f1-domain-types.ts` | `_mappingDeviceIdIsString`, `_mappingUserIdIsString`, `_mappingCreatedAtIsString` |
| `UserProfile.deviceIds` is `string[]` | `f1-domain-types.ts` | `const _deviceIdsIsArray: string[] = _profile.deviceIds` |
| `UserProfile.eventCount` is `number` | `f1-domain-types.ts` | `const _eventCountIsNumber: number = _profile.eventCount` |
| `api.ts` exports `EventIngestionRequest` | `f1-api-types.ts` | `_minimalIngestion satisfies EventIngestionRequest` |
| `EventIngestionRequest.eventName` required, others optional | `f1-api-types.ts` | `_minimalIngestion` (no deviceId/userId), `_userOnlyIngestion` (no deviceId) |
| `api.ts` exports `EventIngestionResponse` | `f1-api-types.ts` | `_ingestionResponse satisfies EventIngestionResponse` |
| `api.ts` exports `ApiErrorResponse` | `f1-api-types.ts` | `_errorResponse satisfies ApiErrorResponse` |
| `api.ts` exports `ResolvedEvent` with `resolvedUserId: string \| null` | `f1-api-types.ts` | `_resolvedEvent` and `_resolvedEventAnonymous` satisfies checks |
| `api.ts` exports `EventQueryParams` (all optional) | `f1-api-types.ts` | `{} satisfies EventQueryParams` |
| `api.ts` exports `EventQueryResponse` with `events` + `total` | `f1-api-types.ts` | `_queryResponse satisfies EventQueryResponse` |
| `api.ts` exports `EventNamesResponse` with `names: string[]` | `f1-api-types.ts` | `_namesResponse satisfies EventNamesResponse` |
| `api.ts` exports `PropertyMeta` with `type: "string" \| "number"` | `f1-api-types.ts` | `_numericProp` and `_stringProp` satisfies checks |
| `api.ts` exports `PropertyMetaResponse` | `f1-api-types.ts` | `_propertyMetaResponse satisfies PropertyMetaResponse` |
| `TrendsMeasure` covers all 6 variants | `f1-api-types.ts` | `_m1`–`_m6` typed as `TrendsMeasure` |
| `TrendsGranularity` covers "daily" \| "weekly" | `f1-api-types.ts` | `_g1`, `_g2` typed as `TrendsGranularity` |
| `TrendsQueryParams.eventName` required; rest optional | `f1-api-types.ts` | `_minimalTrends = { eventName: "..." } satisfies TrendsQueryParams` |
| `api.ts` exports `TrendsDataPoint`, `TrendsSeries`, `TrendsResponse` | `f1-api-types.ts` | `_dataPoint`, `_series`, `_trendsResponse` satisfies checks |
| `FunnelRequest.steps` is `string[]`, `startDate`/`endDate` required | `f1-api-types.ts` | `_funnelRequest satisfies FunnelRequest` |
| `FunnelStep` has all 5 required numeric/string fields | `f1-api-types.ts` | `_funnelStep satisfies FunnelStep` |
| `FunnelResponse` has `steps: FunnelStep[]` + `overallConversion: number` | `f1-api-types.ts` | `_funnelResponse satisfies FunnelResponse` |
| `UserSummary.userId` and `deviceId` are `string \| null` | `f1-api-types.ts` | `_identifiedSummary` (null deviceId) and `_anonymousSummary` (null userId) |
| `UserProfileDetail` extends `UserProfile` fields + `events` + `eventsTotal` | `f1-api-types.ts` | `_profileDetail satisfies UserProfileDetail` |
| `UserProfileParams` has optional `limit`/`offset` | `f1-api-types.ts` | `{} satisfies UserProfileParams` and `{ limit, offset }` variant |
| Barrel `@/lib/types` re-exports all domain types | `f1-barrel-exports.ts` | All domain types imported from `@/lib/types` and used in type annotations |
| Barrel `@/lib/types` re-exports all API types | `f1-barrel-exports.ts` | All 21 API types imported from `@/lib/types` and used in object literals |

---

## Integration gaps

Criteria that require file-existence checks, build validation, or lint runs —
not expressible as unit tests:

| Criterion | Reason unit testing is not applicable |
|-----------|--------------------------------------|
| `pnpm typecheck` exits 0 | Whole-project build check, not a unit test; the type assertion files above are the proxy |
| `pnpm lint` exits 0 | Lint is a static analysis tool run (Biome), not unit-testable |
| `pnpm build` exits 0 | Next.js build check; requires running the full bundler |
| `src/lib/types/domain.ts` file exists | File existence check; shell `ls` or CI artifact check |
| `src/lib/types/api.ts` file exists | File existence check |
| `src/lib/types/index.ts` file exists | File existence check |
| No `any` / no `unknown` on public fields | Enforced by `tsconfig.json` `strict: true` + `@typescript-eslint/no-explicit-any` lint rule; not a runtime assertion |
| Application still builds and starts without errors | Requires running `pnpm dev` or `pnpm build` and checking for startup errors |

---

## How to run

```bash
# Run all compile-time type tests
pnpm typecheck

# Expected behaviour before F1 is implemented:
#   error TS2307: Cannot find module '@/lib/types/domain' or its type declarations
#   error TS2307: Cannot find module '@/lib/types/api' or its type declarations
#   error TS2307: Cannot find module '@/lib/types' or its type declarations
#
# Expected behaviour after F1 is implemented correctly:
#   tsc exits 0, no errors
#
# If F1 is implemented with wrong shapes (e.g. missing field, wrong type),
# the satisfies expressions will produce targeted errors like:
#   error TS2353: Object literal may only specify known properties,
#                and 'resolvedUserId' does not exist in type 'Event'
```
