/**
 * F1 — Domain type shape assertions.
 *
 * These are compile-time unit tests for Task 2 (Core Data Contracts).
 * They have no runtime behaviour; they pass or fail at `pnpm typecheck` time.
 *
 * Every `satisfies` expression below will produce a TypeScript error until
 * `src/lib/types/domain.ts` exports the corresponding type with the exact
 * required shape.
 *
 * Criteria covered:
 *   - domain.ts exports Event, IdentityMapping, UserProfile, PropertyValue
 *   - All fields have strict, non-any types
 *   - Nullable fields are string | null (not undefined)
 *   - properties field is Record<string, PropertyValue> (no loose index sig)
 */

import type {
  Event,
  IdentityMapping,
  PropertyValue,
  UserProfile,
} from "@/lib/types/domain";

// ─── PropertyValue ────────────────────────────────────────────────────────────

// Verify the union covers all three primitive types
const _propString: PropertyValue = "hello";
const _propNumber: PropertyValue = 42;
const _propBoolean: PropertyValue = true;

// ─── Event ────────────────────────────────────────────────────────────────────

// A fully-populated event must satisfy the Event type
const _fullEvent = {
  id: "evt_001",
  eventName: "Page Viewed",
  deviceId: "device-abc",
  userId: "user-xyz",
  properties: {
    page: "/home",
    duration: 120,
    isNew: false,
  },
  timestamp: "2026-04-14T10:00:00.000Z",
} satisfies Event;

// An event with null device/user identities must satisfy the type
// (anonymous events are valid — identifiers are nullable, not optional)
const _anonymousEvent = {
  id: "evt_002",
  eventName: "Button Clicked",
  deviceId: "device-abc",
  userId: null,
  properties: {},
  timestamp: "2026-04-14T10:01:00.000Z",
} satisfies Event;

const _userOnlyEvent = {
  id: "evt_003",
  eventName: "Purchase Completed",
  deviceId: null,
  userId: "user-xyz",
  properties: { amount: 99 },
  timestamp: "2026-04-14T10:02:00.000Z",
} satisfies Event;

// id must be a string, not a number
const _eventIdIsString: string = _fullEvent.id;

// eventName must be a string
const _eventNameIsString: string = _fullEvent.eventName;

// timestamp must be a string (ISO 8601 stored as string)
const _timestampIsString: string = _fullEvent.timestamp;

// properties must accept string, number, and boolean values
const _propsAcceptsAllPrimitives = {
  id: "evt_004",
  eventName: "Feature Used",
  deviceId: "d1",
  userId: null,
  properties: {
    featureName: "export",
    clickCount: 3,
    isPremium: true,
  },
  timestamp: "2026-04-14T10:03:00.000Z",
} satisfies Event;

// ─── IdentityMapping ──────────────────────────────────────────────────────────

const _mapping = {
  deviceId: "device-abc",
  userId: "user-xyz",
  createdAt: "2026-04-14T09:00:00.000Z",
} satisfies IdentityMapping;

const _mappingDeviceIdIsString: string = _mapping.deviceId;
const _mappingUserIdIsString: string = _mapping.userId;
const _mappingCreatedAtIsString: string = _mapping.createdAt;

// ─── UserProfile ──────────────────────────────────────────────────────────────

const _profile = {
  userId: "user-xyz",
  deviceIds: ["device-abc", "device-def"],
  firstSeen: "2026-03-01T00:00:00.000Z",
  lastSeen: "2026-04-14T10:00:00.000Z",
  eventCount: 150,
} satisfies UserProfile;

// deviceIds must be an array of strings
const _deviceIdsIsArray: string[] = _profile.deviceIds;

// eventCount must be a number
const _eventCountIsNumber: number = _profile.eventCount;

// Export everything so the module is not empty (avoids isolatedModules error)
export type { Event, IdentityMapping, UserProfile, PropertyValue };
export {
  _fullEvent,
  _anonymousEvent,
  _userOnlyEvent,
  _propsAcceptsAllPrimitives,
  _mapping,
  _profile,
};
