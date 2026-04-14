/**
 * Unit tests for src/components/users/user-timeline.tsx
 *
 * Tests cover the exported pure helper functions only — no DOM, no HTTP,
 * no database connections.
 *
 * These tests will fail until the generator implements the production file.
 * That is expected and correct.
 *
 * Helpers under test:
 *   - formatEventTimestamp(isoString): formats ISO timestamp for event timeline display
 *     (detailed format including time, e.g. "Apr 14, 2026, 3:42 PM")
 *   - getSourceDeviceLabel(deviceId): returns display label for event source device;
 *     returns "Direct" (or equivalent fallback) when deviceId is null
 */
import { describe, expect, it } from "vitest";
import {
  formatEventTimestamp,
  getSourceDeviceLabel,
} from "@/components/users/user-timeline";

// ---------------------------------------------------------------------------
// formatEventTimestamp
// ---------------------------------------------------------------------------

describe("formatEventTimestamp", () => {
  it("returns a non-empty string for a valid ISO timestamp", () => {
    const result = formatEventTimestamp("2026-04-14T14:15:09.295Z");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("includes the year in the output", () => {
    const result = formatEventTimestamp("2026-04-14T14:15:09.295Z");
    expect(result).toContain("2026");
  });

  it("returns different strings for timestamps that differ by one day", () => {
    const day1 = formatEventTimestamp("2026-04-14T10:00:00.000Z");
    const day2 = formatEventTimestamp("2026-04-15T10:00:00.000Z");
    expect(day1).not.toBe(day2);
  });

  it("returns different strings for timestamps that differ by one hour (same day)", () => {
    const hour1 = formatEventTimestamp("2026-04-14T10:00:00.000Z");
    const hour2 = formatEventTimestamp("2026-04-14T11:00:00.000Z");
    // A detailed timestamp format must distinguish events within the same day
    expect(hour1).not.toBe(hour2);
  });

  it("handles a midnight UTC timestamp without throwing", () => {
    expect(() => formatEventTimestamp("2026-01-01T00:00:00.000Z")).not.toThrow();
  });

  it("handles an end-of-day timestamp without throwing", () => {
    expect(() => formatEventTimestamp("2026-12-31T23:59:59.999Z")).not.toThrow();
  });

  it("returns different output than a date-only format (includes time component)", () => {
    // A timeline needs more precision than just a date; ensure time is reflected
    const ts1 = formatEventTimestamp("2026-04-14T09:00:00.000Z");
    const ts2 = formatEventTimestamp("2026-04-14T21:00:00.000Z");
    // Same day, different hours — must produce different strings
    expect(ts1).not.toBe(ts2);
  });
});

// ---------------------------------------------------------------------------
// getSourceDeviceLabel
// ---------------------------------------------------------------------------

describe("getSourceDeviceLabel", () => {
  it("returns the deviceId string when deviceId is provided", () => {
    const label = getSourceDeviceLabel("device-abc-123");
    expect(label).toBe("device-abc-123");
  });

  it("returns a non-empty fallback string when deviceId is null", () => {
    const label = getSourceDeviceLabel(null);
    expect(typeof label).toBe("string");
    expect(label.length).toBeGreaterThan(0);
  });

  it("returns the same fallback for any null deviceId call", () => {
    // The fallback should be consistent, not random
    const label1 = getSourceDeviceLabel(null);
    const label2 = getSourceDeviceLabel(null);
    expect(label1).toBe(label2);
  });

  it("does not return 'null' or 'undefined' as a string when deviceId is null", () => {
    const label = getSourceDeviceLabel(null);
    expect(label).not.toBe("null");
    expect(label).not.toBe("undefined");
  });

  it("returns different values for different deviceIds", () => {
    const label1 = getSourceDeviceLabel("device-1");
    const label2 = getSourceDeviceLabel("device-2");
    expect(label1).not.toBe(label2);
  });

  it("the null fallback label differs from any real device string", () => {
    // Ensures null and a real device are visually distinguishable
    const nullLabel = getSourceDeviceLabel(null);
    const deviceLabel = getSourceDeviceLabel("device-abc");
    expect(nullLabel).not.toBe(deviceLabel);
  });
});
