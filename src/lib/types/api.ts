/**
 * API request and response contracts for MiniPanel.
 */

import type {
  Event,
  PropertyValue,
  SavedQuery,
  SavedQueryType,
  UserProfile,
} from "./domain";

// ─── Shared ───────────────────────────────────────────────────────────────────

/** Standard error response shape. */
export interface ApiErrorResponse {
  error: string;
}

// ─── Event Ingestion ──────────────────────────────────────────────────────────

/** Request body for the event ingestion endpoint. */
export interface EventIngestionRequest {
  eventName: string;
  deviceId?: string;
  userId?: string;
  /** ISO 8601 timestamp. If omitted, server uses current time. */
  timestamp?: string;
  properties?: Record<string, PropertyValue>;
}

/** Success response for event ingestion. */
export interface EventIngestionResponse {
  /** The identifier of the newly created event. */
  id: string;
}

// ─── Event Query ──────────────────────────────────────────────────────────────

/** An event with the resolved user identity applied on the read path. */
export interface ResolvedEvent extends Event {
  /** Resolved user identity after identity resolution, or null if still anonymous. */
  resolvedUserId: string | null;
}

/** Query parameters for the event list endpoint. */
export interface EventQueryParams {
  /** Filter to a specific event name. */
  eventName?: string;
  /** Maximum number of events to return. */
  limit?: number;
  /** Number of events to skip (for pagination). */
  offset?: number;
}

/** Response from the event list endpoint. */
export interface EventQueryResponse {
  events: ResolvedEvent[];
  /** Total number of matching events (for pagination). */
  total: number;
}

/** Response from the distinct event names endpoint. */
export interface EventNamesResponse {
  names: string[];
}

// ─── Property Metadata ────────────────────────────────────────────────────────

/** Metadata about a single property key for a given event type. */
export interface PropertyMeta {
  key: string;
  /** Detected type based on sampled values. */
  type: "string" | "number";
}

/** Response from the property metadata endpoint. */
export interface PropertyMetaResponse {
  properties: PropertyMeta[];
}

// ─── Trends ───────────────────────────────────────────────────────────────────

/** The measure to compute for the trend series. */
export type TrendsMeasure =
  | "total_events"
  | "unique_users"
  | "sum"
  | "average"
  | "min"
  | "max";

/** Time bucket granularity for trend aggregation. */
export type TrendsGranularity = "daily" | "weekly";

/** Query parameters for the trends endpoint. */
export interface TrendsQueryParams {
  eventName: string;
  measure?: TrendsMeasure;
  /** ISO 8601 date string (YYYY-MM-DD). */
  startDate?: string;
  /** ISO 8601 date string (YYYY-MM-DD). */
  endDate?: string;
  granularity?: TrendsGranularity;
  /** Property key to break down by. */
  breakdownBy?: string;
  /** Property key to aggregate (required for sum/average/min/max measures). */
  property?: string;
}

/** A single date-value pair in a time series. */
export interface TrendsDataPoint {
  /** ISO 8601 date string (YYYY-MM-DD). */
  date: string;
  value: number;
}

/** A named time series of date-value pairs. */
export interface TrendsSeries {
  name: string;
  data: TrendsDataPoint[];
}

/** Response from the trends endpoint. */
export interface TrendsResponse {
  series: TrendsSeries[];
}

// ─── Funnel Analysis ─────────────────────────────────────────────────────────

/** Request body for funnel analysis. */
export interface FunnelRequest {
  /** Ordered list of 2–5 event names defining the funnel steps. */
  steps: string[];
  /** ISO 8601 date string (YYYY-MM-DD). */
  startDate: string;
  /** ISO 8601 date string (YYYY-MM-DD). */
  endDate: string;
}

/** A single step in a funnel analysis result. */
export interface FunnelStep {
  stepNumber: number;
  eventName: string;
  /** Number of unique resolved users who reached this step. */
  count: number;
  /** Conversion rate from the previous step (0–100). Step 1 is 100. */
  conversionFromPrevious: number;
  /** Conversion rate from step 1 to this step (0–100). */
  conversionFromFirst: number;
}

/** Response from the funnel analysis endpoint. */
export interface FunnelResponse {
  steps: FunnelStep[];
  /** Overall conversion rate from step 1 to the last step (0–100). */
  overallConversion: number;
}

// ─── User Profiles ────────────────────────────────────────────────────────────

/** Query parameters for user search. */
export interface UserSearchParams {
  query: string;
}

/** A summary of a user for search results. */
export interface UserSummary {
  /** Resolved user identity, or null for permanently anonymous users. */
  userId: string | null;
  /** A device identity for the user (or the primary device for anonymous users). */
  deviceId: string | null;
  eventCount: number;
  /** ISO 8601 timestamp of the most recent event. */
  lastSeen: string;
}

/** Response from the user search endpoint. */
export interface UserSearchResponse {
  users: UserSummary[];
}

/** Full user profile with identity cluster and paginated event list. */
export interface UserProfileDetail extends UserProfile {
  /** Paginated list of all events attributed to this user (chronological). */
  events: ResolvedEvent[];
  /** Total number of events attributed to this user (for pagination). */
  eventsTotal: number;
}

/** Query parameters for the user profile detail endpoint. */
export interface UserProfileParams {
  limit?: number;
  offset?: number;
}

// ─── Saved Queries ────────────────────────────────────────────────────────────

/** Request body for creating a saved query. */
export interface SavedQueryCreateRequest {
  /** Human-readable name for the saved query. */
  name: string;
  /** Whether this is a trends or funnel query. */
  type: SavedQueryType;
  /** The full set of parameters defining the query. */
  config: Record<string, unknown>;
}

/** Response returned when creating or retrieving a saved query. */
export type SavedQueryResponse = SavedQuery;

/** Response from the saved queries list endpoint. */
export interface SavedQueryListResponse {
  queries: SavedQuery[];
}
