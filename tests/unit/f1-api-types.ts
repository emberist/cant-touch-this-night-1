/**
 * F1 — API contract shape assertions.
 *
 * Compile-time unit tests for all API request/response types defined in
 * `src/lib/types/api.ts`. They pass or fail at `pnpm typecheck` time.
 *
 * Criteria covered:
 *   - api.ts exports every required request/response type
 *   - EventIngestionRequest: eventName required; deviceId/userId/timestamp/properties optional
 *   - EventIngestionResponse: id string
 *   - ApiErrorResponse: error string
 *   - ResolvedEvent: includes resolvedUserId: string | null plus Event fields
 *   - EventQueryParams: all optional filters
 *   - EventQueryResponse: events array + total number
 *   - EventNamesResponse: names string array
 *   - PropertyMeta: key string, type "string" | "number"
 *   - PropertyMetaResponse: properties PropertyMeta array
 *   - TrendsMeasure: exact union "total_events"|"unique_users"|"sum"|"average"|"min"|"max"
 *   - TrendsGranularity: exact union "daily" | "weekly"
 *   - TrendsQueryParams: eventName required; rest optional
 *   - TrendsDataPoint: date string, value number
 *   - TrendsSeries: name string, data TrendsDataPoint array
 *   - TrendsResponse: series TrendsSeries array
 *   - FunnelRequest: steps string[], startDate, endDate
 *   - FunnelStep: stepNumber, eventName, count, conversionFromPrevious, conversionFromFirst
 *   - FunnelResponse: steps FunnelStep array, overallConversion number
 *   - UserSearchParams: query string
 *   - UserSummary: userId nullable, deviceId nullable, eventCount, lastSeen
 *   - UserSearchResponse: users UserSummary array
 *   - UserProfileDetail: extends UserProfile fields + events + eventsTotal
 *   - UserProfileParams: optional limit, offset
 */

import type {
  ApiErrorResponse,
  EventIngestionRequest,
  EventIngestionResponse,
  EventNamesResponse,
  EventQueryParams,
  EventQueryResponse,
  FunnelRequest,
  FunnelResponse,
  FunnelStep,
  PropertyMeta,
  PropertyMetaResponse,
  ResolvedEvent,
  TrendsDataPoint,
  TrendsGranularity,
  TrendsMeasure,
  TrendsQueryParams,
  TrendsResponse,
  TrendsSeries,
  UserProfileDetail,
  UserProfileParams,
  UserSearchParams,
  UserSearchResponse,
  UserSummary,
} from "@/lib/types/api";

// ─── EventIngestionRequest ────────────────────────────────────────────────────

// Minimal valid request (name + one identity)
const _minimalIngestion = {
  eventName: "Page Viewed",
  deviceId: "device-abc",
} satisfies EventIngestionRequest;

// Full request with all optional fields
const _fullIngestion = {
  eventName: "Purchase Completed",
  deviceId: "device-abc",
  userId: "user-xyz",
  timestamp: "2026-04-14T10:00:00.000Z",
  properties: { amount: 99, plan: "pro", isUpgrade: true },
} satisfies EventIngestionRequest;

// Request with only userId (deviceId must be optional)
const _userOnlyIngestion = {
  eventName: "Signup Completed",
  userId: "user-xyz",
} satisfies EventIngestionRequest;

// eventName must be string
const _ingestionEventName: string = _minimalIngestion.eventName;

// ─── EventIngestionResponse ───────────────────────────────────────────────────

const _ingestionResponse = {
  id: "evt_abc123",
} satisfies EventIngestionResponse;

const _responseIdIsString: string = _ingestionResponse.id;

// ─── ApiErrorResponse ─────────────────────────────────────────────────────────

const _errorResponse = {
  error: "event_name is required",
} satisfies ApiErrorResponse;

const _errorMessageIsString: string = _errorResponse.error;

// ─── ResolvedEvent ────────────────────────────────────────────────────────────

// resolvedUserId must be present and nullable
const _resolvedEvent = {
  id: "evt_001",
  eventName: "Page Viewed",
  deviceId: "device-abc",
  userId: null,
  properties: { page: "/home" },
  timestamp: "2026-04-14T10:00:00.000Z",
  resolvedUserId: "user-xyz",
} satisfies ResolvedEvent;

const _resolvedEventAnonymous = {
  id: "evt_002",
  eventName: "Button Clicked",
  deviceId: "device-abc",
  userId: null,
  properties: {},
  timestamp: "2026-04-14T10:01:00.000Z",
  resolvedUserId: null,
} satisfies ResolvedEvent;

// resolvedUserId is string | null
const _resolvedUserIdNullable: string | null = _resolvedEvent.resolvedUserId;

// ─── EventQueryParams ─────────────────────────────────────────────────────────

// All fields optional
const _emptyQuery = {} satisfies EventQueryParams;
const _filteredQuery = {
  eventName: "Page Viewed",
  limit: 50,
  offset: 100,
} satisfies EventQueryParams;

// ─── EventQueryResponse ───────────────────────────────────────────────────────

const _queryResponse = {
  events: [_resolvedEvent],
  total: 1024,
} satisfies EventQueryResponse;

const _totalIsNumber: number = _queryResponse.total;
const _eventsIsArray: ResolvedEvent[] = _queryResponse.events;

// ─── EventNamesResponse ───────────────────────────────────────────────────────

const _namesResponse = {
  names: ["Page Viewed", "Button Clicked", "Signup Completed"],
} satisfies EventNamesResponse;

const _namesIsStringArray: string[] = _namesResponse.names;

// ─── PropertyMeta ─────────────────────────────────────────────────────────────

const _numericProp = {
  key: "amount",
  type: "number",
} satisfies PropertyMeta;

const _stringProp = {
  key: "page",
  type: "string",
} satisfies PropertyMeta;

// type discriminator is exactly "string" | "number"
const _propType: "string" | "number" = _numericProp.type;

// ─── PropertyMetaResponse ─────────────────────────────────────────────────────

const _propertyMetaResponse = {
  properties: [_numericProp, _stringProp],
} satisfies PropertyMetaResponse;

const _propertiesIsArray: PropertyMeta[] = _propertyMetaResponse.properties;

// ─── TrendsMeasure ────────────────────────────────────────────────────────────

// All six measure variants must be valid
const _m1: TrendsMeasure = "total_events";
const _m2: TrendsMeasure = "unique_users";
const _m3: TrendsMeasure = "sum";
const _m4: TrendsMeasure = "average";
const _m5: TrendsMeasure = "min";
const _m6: TrendsMeasure = "max";

// ─── TrendsGranularity ────────────────────────────────────────────────────────

const _g1: TrendsGranularity = "daily";
const _g2: TrendsGranularity = "weekly";

// ─── TrendsQueryParams ────────────────────────────────────────────────────────

// Minimal: eventName required
const _minimalTrends = {
  eventName: "Page Viewed",
} satisfies TrendsQueryParams;

// Full with all optional fields
const _fullTrends = {
  eventName: "Purchase Completed",
  measure: "sum" as TrendsMeasure,
  startDate: "2026-03-15",
  endDate: "2026-04-14",
  granularity: "weekly" as TrendsGranularity,
  breakdownBy: "plan",
  property: "amount",
} satisfies TrendsQueryParams;

const _trendsEventNameIsString: string = _minimalTrends.eventName;

// ─── TrendsDataPoint ─────────────────────────────────────────────────────────

const _dataPoint = {
  date: "2026-04-14",
  value: 42,
} satisfies TrendsDataPoint;

const _dpDateIsString: string = _dataPoint.date;
const _dpValueIsNumber: number = _dataPoint.value;

// ─── TrendsSeries ─────────────────────────────────────────────────────────────

const _series = {
  name: "Page Viewed",
  data: [_dataPoint],
} satisfies TrendsSeries;

const _seriesNameIsString: string = _series.name;
const _seriesDataIsArray: TrendsDataPoint[] = _series.data;

// ─── TrendsResponse ───────────────────────────────────────────────────────────

const _trendsResponse = {
  series: [_series],
} satisfies TrendsResponse;

const _seriesIsArray: TrendsSeries[] = _trendsResponse.series;

// ─── FunnelRequest ────────────────────────────────────────────────────────────

const _funnelRequest = {
  steps: ["Page Viewed", "Signup Started", "Signup Completed"],
  startDate: "2026-03-15",
  endDate: "2026-04-14",
} satisfies FunnelRequest;

const _stepsIsStringArray: string[] = _funnelRequest.steps;
const _startDateIsString: string = _funnelRequest.startDate;
const _endDateIsString: string = _funnelRequest.endDate;

// ─── FunnelStep ───────────────────────────────────────────────────────────────

const _funnelStep = {
  stepNumber: 1,
  eventName: "Page Viewed",
  count: 1000,
  conversionFromPrevious: 100,
  conversionFromFirst: 100,
} satisfies FunnelStep;

const _stepNumberIsNumber: number = _funnelStep.stepNumber;
const _countIsNumber: number = _funnelStep.count;
const _convPrevIsNumber: number = _funnelStep.conversionFromPrevious;
const _convFirstIsNumber: number = _funnelStep.conversionFromFirst;

// ─── FunnelResponse ───────────────────────────────────────────────────────────

const _funnelResponse = {
  steps: [_funnelStep],
  overallConversion: 12.5,
} satisfies FunnelResponse;

const _overallConvIsNumber: number = _funnelResponse.overallConversion;
const _funnelStepsIsArray: FunnelStep[] = _funnelResponse.steps;

// ─── UserSearchParams ─────────────────────────────────────────────────────────

const _userSearchParams = {
  query: "alice@example.com",
} satisfies UserSearchParams;

const _queryIsString: string = _userSearchParams.query;

// ─── UserSummary ──────────────────────────────────────────────────────────────

// Identified user: has userId, may or may not have deviceId
const _identifiedSummary = {
  userId: "user-xyz",
  deviceId: "device-abc",
  eventCount: 87,
  lastSeen: "2026-04-14T10:00:00.000Z",
} satisfies UserSummary;

// Anonymous user: userId is null, deviceId present
const _anonymousSummary = {
  userId: null,
  deviceId: "device-anon",
  eventCount: 3,
  lastSeen: "2026-04-10T08:00:00.000Z",
} satisfies UserSummary;

// userId and deviceId must both be nullable
const _summaryUserIdNullable: string | null = _identifiedSummary.userId;
const _summaryDeviceIdNullable: string | null = _anonymousSummary.deviceId;
const _summaryEventCountIsNumber: number = _identifiedSummary.eventCount;
const _summaryLastSeenIsString: string = _identifiedSummary.lastSeen;

// ─── UserSearchResponse ───────────────────────────────────────────────────────

const _userSearchResponse = {
  users: [_identifiedSummary, _anonymousSummary],
} satisfies UserSearchResponse;

const _usersIsArray: UserSummary[] = _userSearchResponse.users;

// ─── UserProfileDetail ────────────────────────────────────────────────────────

const _profileDetail = {
  // UserProfile base fields
  userId: "user-xyz",
  deviceIds: ["device-abc", "device-def"],
  firstSeen: "2026-03-01T00:00:00.000Z",
  lastSeen: "2026-04-14T10:00:00.000Z",
  eventCount: 150,
  // UserProfileDetail extensions
  events: [_resolvedEvent],
  eventsTotal: 150,
} satisfies UserProfileDetail;

const _detailEventsIsArray: ResolvedEvent[] = _profileDetail.events;
const _detailEventsTotalIsNumber: number = _profileDetail.eventsTotal;
const _detailDeviceIdsIsArray: string[] = _profileDetail.deviceIds;

// ─── UserProfileParams ────────────────────────────────────────────────────────

// All optional
const _emptyProfileParams = {} satisfies UserProfileParams;
const _profileParams = { limit: 25, offset: 50 } satisfies UserProfileParams;

// Export to avoid isolatedModules errors
export type {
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
  _minimalIngestion,
  _fullIngestion,
  _userOnlyIngestion,
  _ingestionResponse,
  _errorResponse,
  _resolvedEvent,
  _resolvedEventAnonymous,
  _emptyQuery,
  _filteredQuery,
  _queryResponse,
  _namesResponse,
  _numericProp,
  _stringProp,
  _propertyMetaResponse,
  _m1,
  _m2,
  _m3,
  _m4,
  _m5,
  _m6,
  _g1,
  _g2,
  _minimalTrends,
  _fullTrends,
  _dataPoint,
  _series,
  _trendsResponse,
  _funnelRequest,
  _funnelStep,
  _funnelResponse,
  _userSearchParams,
  _identifiedSummary,
  _anonymousSummary,
  _userSearchResponse,
  _profileDetail,
  _emptyProfileParams,
  _profileParams,
};
