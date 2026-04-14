/**
 * Unit tests for src/components/users/user-search.tsx
 *
 * Tests cover the exported pure helper functions only — no DOM, no HTTP,
 * no database connections.
 *
 * These tests will fail until the generator implements the production file.
 * That is expected and correct.
 *
 * Helpers under test:
 *   - formatLastSeen(isoString): formats ISO timestamp to a readable "last seen" date
 *   - getUserDisplayLabel(userId, deviceId): builds display label for a user in search results
 *   - buildUserProfilePath(userId, deviceId): constructs the URL path for user profile navigation
 */
import { describe, expect, it } from "vitest";
import {
  buildUserProfilePath,
  formatLastSeen,
  getUserDisplayLabel,
} from "@/components/users/user-search";

// ---------------------------------------------------------------------------
// formatLastSeen
// ---------------------------------------------------------------------------

describe("formatLastSeen", () => {
  it("returns a non-empty string for a valid ISO timestamp", () => {
    const result = formatLastSeen("2026-04-14T14:15:09.295Z");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("includes the year in the output", () => {
    const result = formatLastSeen("2026-04-14T14:15:09.295Z");
    expect(result).toContain("2026");
  });

  it("returns different strings for timestamps in different months", () => {
    const jan = formatLastSeen("2026-01-01T00:00:00.000Z");
    const dec = formatLastSeen("2026-12-01T00:00:00.000Z");
    expect(jan).not.toBe(dec);
  });

  it("returns different strings for timestamps in different years", () => {
    const y2025 = formatLastSeen("2025-06-01T00:00:00.000Z");
    const y2026 = formatLastSeen("2026-06-01T00:00:00.000Z");
    expect(y2025).not.toBe(y2026);
  });

  it("handles a midnight UTC timestamp without throwing", () => {
    expect(() => formatLastSeen("2026-01-01T00:00:00.000Z")).not.toThrow();
  });

  it("handles an end-of-day timestamp without throwing", () => {
    expect(() => formatLastSeen("2026-12-31T23:59:59.999Z")).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// getUserDisplayLabel
// ---------------------------------------------------------------------------

describe("getUserDisplayLabel", () => {
  it("returns the userId when userId is provided", () => {
    const label = getUserDisplayLabel("user@example.com", "dev-abc");
    expect(label).toBe("user@example.com");
  });

  it("returns the userId regardless of whether deviceId is provided", () => {
    const withDevice = getUserDisplayLabel("user-1", "dev-1");
    const withoutDevice = getUserDisplayLabel("user-1", null);
    expect(withDevice).toBe("user-1");
    expect(withoutDevice).toBe("user-1");
  });

  it("returns the deviceId when userId is null", () => {
    const label = getUserDisplayLabel(null, "device-xyz-123");
    expect(label).toBe("device-xyz-123");
  });

  it("returns a non-empty fallback string when both userId and deviceId are null", () => {
    const label = getUserDisplayLabel(null, null);
    expect(typeof label).toBe("string");
    expect(label.length).toBeGreaterThan(0);
  });

  it("prefers userId over deviceId when both are present", () => {
    const label = getUserDisplayLabel("alice@example.com", "device-abc");
    expect(label).toBe("alice@example.com");
    expect(label).not.toBe("device-abc");
  });

  it("does not include the deviceId in the output when userId is present", () => {
    const label = getUserDisplayLabel("user@example.com", "device-should-not-appear");
    expect(label).not.toContain("device-should-not-appear");
  });
});

// ---------------------------------------------------------------------------
// buildUserProfilePath
// ---------------------------------------------------------------------------

describe("buildUserProfilePath", () => {
  it("returns a path starting with /users/ when userId is provided", () => {
    const path = buildUserProfilePath("user-123", null);
    expect(path.startsWith("/users/")).toBe(true);
  });

  it("includes the userId in the path when userId is provided", () => {
    const path = buildUserProfilePath("user@example.com", null);
    expect(path).toContain("user@example.com");
  });

  it("returns a path starting with /users/ when userId is null but deviceId is provided", () => {
    const path = buildUserProfilePath(null, "device-abc");
    expect(path.startsWith("/users/")).toBe(true);
  });

  it("includes the deviceId in the path when userId is null", () => {
    const path = buildUserProfilePath(null, "device-abc");
    expect(path).toContain("device-abc");
  });

  it("returns different paths for different userIds", () => {
    const path1 = buildUserProfilePath("user-1", null);
    const path2 = buildUserProfilePath("user-2", null);
    expect(path1).not.toBe(path2);
  });

  it("returns different paths for a userId vs deviceId with the same value", () => {
    // A userId path and an anonymous-device path for the same string must differ
    // so the profile page can distinguish between them.
    const userPath = buildUserProfilePath("abc", null);
    const devicePath = buildUserProfilePath(null, "abc");
    expect(userPath).not.toBe(devicePath);
  });

  it("returns a string when both userId and deviceId are null", () => {
    const path = buildUserProfilePath(null, null);
    expect(typeof path).toBe("string");
    expect(path.length).toBeGreaterThan(0);
  });

  it("uses the userId path (not deviceId path) when both are supplied", () => {
    const userOnlyPath = buildUserProfilePath("user-1", null);
    const bothPath = buildUserProfilePath("user-1", "device-abc");
    // userId should win — same result as if deviceId were null
    expect(bothPath).toBe(userOnlyPath);
  });
});
