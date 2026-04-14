/**
 * Unit tests for src/lib/colors.ts (F28).
 *
 * Verifies the shared color constants module:
 *  - exports EVENT_BADGE_COLORS as a Record<string, string>
 *  - exports CHART_COLORS as a string[] of hex colors
 *  - exports FUNNEL_STEP_COLORS as a string[]
 *  - exports eventBadgeColor as a function
 *  - EVENT_BADGE_COLORS contains entries for known event types
 *  - CHART_COLORS entries are valid hex color strings
 *  - eventBadgeColor returns a class string for known names
 *  - eventBadgeColor returns a non-empty fallback for unknown names
 *
 * These tests will fail (module not found) until the generator creates
 * src/lib/colors.ts — that is expected and correct.
 *
 * F28 sprint contract criteria covered:
 *   - File src/lib/colors.ts exists and exports EVENT_BADGE_COLORS, CHART_COLORS, eventBadgeColor
 */
import { describe, expect, it } from "vitest";

// Will fail with "Cannot find module" until the generator creates this file.
import {
  CHART_COLORS,
  EVENT_BADGE_COLORS,
  FUNNEL_STEP_COLORS,
  eventBadgeColor,
} from "@/lib/colors";

// ---------------------------------------------------------------------------
// 1. Module exports — shape checks
// ---------------------------------------------------------------------------

describe("colors module — exports", () => {
  it("exports EVENT_BADGE_COLORS as a non-null object", () => {
    expect(EVENT_BADGE_COLORS).toBeDefined();
    expect(typeof EVENT_BADGE_COLORS).toBe("object");
    expect(EVENT_BADGE_COLORS).not.toBeNull();
  });

  it("exports CHART_COLORS as an array", () => {
    expect(Array.isArray(CHART_COLORS)).toBe(true);
  });

  it("exports FUNNEL_STEP_COLORS as an array", () => {
    expect(Array.isArray(FUNNEL_STEP_COLORS)).toBe(true);
  });

  it("exports eventBadgeColor as a function", () => {
    expect(typeof eventBadgeColor).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 2. CHART_COLORS — structure and content
// ---------------------------------------------------------------------------

describe("CHART_COLORS", () => {
  it("contains at least 5 colors", () => {
    expect(CHART_COLORS.length).toBeGreaterThanOrEqual(5);
  });

  it("each entry is a non-empty string", () => {
    for (const color of CHART_COLORS) {
      expect(typeof color).toBe("string");
      expect(color.length).toBeGreaterThan(0);
    }
  });

  it('each entry starts with "#" (CSS hex color)', () => {
    for (const color of CHART_COLORS) {
      expect(color.startsWith("#")).toBe(true);
    }
  });

  it("all entries are distinct (no duplicates)", () => {
    expect(new Set(CHART_COLORS).size).toBe(CHART_COLORS.length);
  });
});

// ---------------------------------------------------------------------------
// 3. FUNNEL_STEP_COLORS — structure and content
// ---------------------------------------------------------------------------

describe("FUNNEL_STEP_COLORS", () => {
  it("contains at least 2 entries (min funnel steps)", () => {
    expect(FUNNEL_STEP_COLORS.length).toBeGreaterThanOrEqual(2);
  });

  it("each entry is a non-empty string", () => {
    for (const color of FUNNEL_STEP_COLORS) {
      expect(typeof color).toBe("string");
      expect(color.length).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// 4. EVENT_BADGE_COLORS — known event type entries
// ---------------------------------------------------------------------------

describe("EVENT_BADGE_COLORS — known event types", () => {
  const knownEventTypes = [
    "Page Viewed",
    "Button Clicked",
    "Signup Started",
    "Signup Completed",
    "Purchase Completed",
    "Feature Used",
  ];

  for (const eventType of knownEventTypes) {
    it(`contains an entry for "${eventType}"`, () => {
      expect(Object.prototype.hasOwnProperty.call(EVENT_BADGE_COLORS, eventType)).toBe(true);
    });

    it(`"${eventType}" maps to a non-empty string`, () => {
      const value = EVENT_BADGE_COLORS[eventType];
      expect(typeof value).toBe("string");
      expect((value as string).length).toBeGreaterThan(0);
    });
  }

  it("has at least 5 known event type entries", () => {
    expect(Object.keys(EVENT_BADGE_COLORS).length).toBeGreaterThanOrEqual(5);
  });
});

// ---------------------------------------------------------------------------
// 5. eventBadgeColor — return values
// ---------------------------------------------------------------------------

describe("eventBadgeColor", () => {
  it("returns a non-empty string for a known event name", () => {
    const result = eventBadgeColor("Page Viewed");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("returns the same value as EVENT_BADGE_COLORS lookup for known events", () => {
    expect(eventBadgeColor("Page Viewed")).toBe(EVENT_BADGE_COLORS["Page Viewed"]);
    expect(eventBadgeColor("Button Clicked")).toBe(EVENT_BADGE_COLORS["Button Clicked"]);
    expect(eventBadgeColor("Purchase Completed")).toBe(
      EVENT_BADGE_COLORS["Purchase Completed"],
    );
  });

  it("returns a non-empty fallback string for an unknown event name", () => {
    const result = eventBadgeColor("__totally_unknown_event_xyz__");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("returns a non-empty fallback string for an empty string event name", () => {
    const result = eventBadgeColor("");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("returns different values for different known event types", () => {
    const pageViewed = eventBadgeColor("Page Viewed");
    const purchaseCompleted = eventBadgeColor("Purchase Completed");
    expect(pageViewed).not.toBe(purchaseCompleted);
  });

  it("unknown events all return the same fallback value", () => {
    const fallback1 = eventBadgeColor("__unknown_a__");
    const fallback2 = eventBadgeColor("__unknown_b__");
    expect(fallback1).toBe(fallback2);
  });
});
