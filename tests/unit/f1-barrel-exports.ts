/**
 * F1 — Barrel re-export assertions.
 *
 * Verifies that `src/lib/types/index.ts` re-exports everything from both
 * `domain.ts` and `api.ts`, making them available via the single import path
 * `@/lib/types`.
 *
 * Criteria covered:
 *   - Barrel file (`src/lib/types/index.ts`) re-exports domain types
 *   - Barrel file re-exports all API types
 *   - Contracts are referenceable by other parts of the system via `@/lib/types`
 */

// All domain types must be reachable through the barrel
// All API types must be reachable through the barrel
import type {
  ApiErrorResponse,
  Event,
  EventIngestionRequest,
  EventIngestionResponse,
  EventNamesResponse,
  EventQueryParams,
  EventQueryResponse,
  FunnelRequest,
  FunnelResponse,
  FunnelStep,
  IdentityMapping,
  PropertyMeta,
  PropertyMetaResponse,
  PropertyValue,
  ResolvedEvent,
  TrendsDataPoint,
  TrendsGranularity,
  TrendsMeasure,
  TrendsQueryParams,
  TrendsResponse,
  TrendsSeries,
  UserProfile,
  UserProfileDetail,
  UserProfileParams,
  UserSearchParams,
  UserSearchResponse,
  UserSummary,
} from "@/lib/types";

// If the barrel is wired correctly, all the following type usages compile.
// If any type is missing from the barrel, tsc reports "Module ... has no exported
// member 'X'" and this file fails to type-check.

const _domainEventShape: Event = {
  id: "e1",
  eventName: "Test",
  deviceId: "d1",
  userId: null,
  properties: {},
  timestamp: "2026-04-14T00:00:00.000Z",
};

const _domainMappingShape: IdentityMapping = {
  deviceId: "d1",
  userId: "u1",
  createdAt: "2026-04-14T00:00:00.000Z",
};

const _domainProfileShape: UserProfile = {
  userId: "u1",
  deviceIds: ["d1"],
  firstSeen: "2026-04-14T00:00:00.000Z",
  lastSeen: "2026-04-14T00:00:00.000Z",
  eventCount: 1,
};

const _propValue: PropertyValue = "test";

const _ingestionReq: EventIngestionRequest = {
  eventName: "Test",
  deviceId: "d1",
};

const _ingestionRes: EventIngestionResponse = { id: "e1" };

const _apiError: ApiErrorResponse = { error: "bad request" };

const _resolvedEvt: ResolvedEvent = {
  id: "e1",
  eventName: "Test",
  deviceId: "d1",
  userId: null,
  properties: {},
  timestamp: "2026-04-14T00:00:00.000Z",
  resolvedUserId: "u1",
};

const _eqp: EventQueryParams = { limit: 50 };
const _eqr: EventQueryResponse = { events: [_resolvedEvt], total: 1 };
const _enr: EventNamesResponse = { names: ["Test"] };

const _pm: PropertyMeta = { key: "amount", type: "number" };
const _pmr: PropertyMetaResponse = { properties: [_pm] };

const _measure: TrendsMeasure = "total_events";
const _granularity: TrendsGranularity = "daily";
const _tqp: TrendsQueryParams = { eventName: "Test" };
const _tdp: TrendsDataPoint = { date: "2026-04-14", value: 10 };
const _ts: TrendsSeries = { name: "Test", data: [_tdp] };
const _tr: TrendsResponse = { series: [_ts] };

const _fr: FunnelRequest = {
  steps: ["A", "B"],
  startDate: "2026-03-15",
  endDate: "2026-04-14",
};
const _fs: FunnelStep = {
  stepNumber: 1,
  eventName: "A",
  count: 100,
  conversionFromPrevious: 100,
  conversionFromFirst: 100,
};
const _funnelRes: FunnelResponse = { steps: [_fs], overallConversion: 50 };

const _usp: UserSearchParams = { query: "test" };
const _us: UserSummary = {
  userId: "u1",
  deviceId: null,
  eventCount: 5,
  lastSeen: "2026-04-14T00:00:00.000Z",
};
const _usr: UserSearchResponse = { users: [_us] };

const _upd: UserProfileDetail = {
  userId: "u1",
  deviceIds: ["d1"],
  firstSeen: "2026-04-14T00:00:00.000Z",
  lastSeen: "2026-04-14T00:00:00.000Z",
  eventCount: 1,
  events: [_resolvedEvt],
  eventsTotal: 1,
};

const _upp: UserProfileParams = { limit: 25 };

// Export everything so isolatedModules doesn't complain
export type {
  Event,
  IdentityMapping,
  UserProfile,
  PropertyValue,
  EventIngestionRequest,
  EventIngestionResponse,
  ApiErrorResponse,
  ResolvedEvent,
  EventQueryParams,
  EventQueryResponse,
  EventNamesResponse,
  PropertyMeta,
  PropertyMetaResponse,
  TrendsMeasure,
  TrendsGranularity,
  TrendsQueryParams,
  TrendsDataPoint,
  TrendsSeries,
  TrendsResponse,
  FunnelRequest,
  FunnelStep,
  FunnelResponse,
  UserSearchParams,
  UserSummary,
  UserSearchResponse,
  UserProfileDetail,
  UserProfileParams,
};
export {
  _domainEventShape,
  _domainMappingShape,
  _domainProfileShape,
  _propValue,
  _ingestionReq,
  _ingestionRes,
  _apiError,
  _resolvedEvt,
  _eqp,
  _eqr,
  _enr,
  _pm,
  _pmr,
  _measure,
  _granularity,
  _tqp,
  _tdp,
  _ts,
  _tr,
  _fr,
  _fs,
  _funnelRes,
  _usp,
  _us,
  _usr,
  _upd,
  _upp,
};
