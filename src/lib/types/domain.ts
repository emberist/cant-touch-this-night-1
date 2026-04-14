/**
 * Core domain object types for MiniPanel.
 */

/** A single property value — string, number, or boolean. */
export type PropertyValue = string | number | boolean;

/** A raw analytics event stored in the system. */
export interface Event {
  /** Unique identifier for this event. */
  id: string;
  /** The name of the event (e.g. "Page Viewed"). */
  eventName: string;
  /** The device identity that sent the event, or null if not provided. */
  deviceId: string | null;
  /** The user identity at ingestion time, or null if anonymous. */
  userId: string | null;
  /** Arbitrary key-value properties attached to the event. */
  properties: Record<string, PropertyValue>;
  /** ISO 8601 timestamp of when the event occurred. */
  timestamp: string;
}

/** A permanent link between a device identity and a user identity. */
export interface IdentityMapping {
  /** The device identity. Unique — each device maps to exactly one user. */
  deviceId: string;
  /** The user identity this device is mapped to. */
  userId: string;
  /** ISO 8601 timestamp of when the mapping was created. */
  createdAt: string;
}

/** The type of a saved query — either a trends analysis or a funnel. */
export type SavedQueryType = "trends" | "funnel";

/** A persisted analysis configuration that can be reloaded later. */
export interface SavedQuery {
  /** Unique identifier for this saved query. */
  id: string;
  /** Human-readable name for the saved query. */
  name: string;
  /** Whether this is a trends or funnel query. */
  type: SavedQueryType;
  /** The full set of parameters defining the query. */
  config: Record<string, unknown>;
  /** ISO 8601 timestamp of when the query was saved. */
  createdAt: string;
}

/** Aggregated view of a resolved user and all their associated devices. */
export interface UserProfile {
  /** The resolved user identity. */
  userId: string;
  /** All device identities linked to this user via identity resolution. */
  deviceIds: string[];
  /** ISO 8601 timestamp of the earliest event attributed to this user. */
  firstSeen: string;
  /** ISO 8601 timestamp of the most recent event attributed to this user. */
  lastSeen: string;
  /** Total number of events attributed to this user. */
  eventCount: number;
}
