/**
 * Barrel re-export for all MiniPanel type contracts.
 * Import from "@/lib/types" to access domain and API types.
 */

export type {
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
  SavedQueryCreateRequest,
  SavedQueryListResponse,
  SavedQueryResponse,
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
} from "./api";
export type {
  Event,
  IdentityMapping,
  PropertyValue,
  SavedQuery,
  SavedQueryType,
  UserProfile,
} from "./domain";
