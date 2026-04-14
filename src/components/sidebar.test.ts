/**
 * Unit tests for src/components/sidebar.tsx
 *
 * Tests cover the exported pure data and logic that can be verified
 * without a DOM or React rendering context:
 *   - NAV_ITEMS: all 4 sections present with correct labels and hrefs
 *   - isActiveRoute: pathname-matching logic
 */
import { describe, expect, it } from "vitest";
import { NAV_ITEMS, isActiveRoute } from "@/components/sidebar";

// ---------------------------------------------------------------------------
// NAV_ITEMS
// ---------------------------------------------------------------------------

describe("NAV_ITEMS", () => {
  it("contains exactly 4 navigation items", () => {
    expect(NAV_ITEMS).toHaveLength(4);
  });

  it("includes Event Explorer linking to /events", () => {
    expect(NAV_ITEMS).toContainEqual({ label: "Event Explorer", href: "/events" });
  });

  it("includes Insights linking to /insights", () => {
    expect(NAV_ITEMS).toContainEqual({ label: "Insights", href: "/insights" });
  });

  it("includes Funnels linking to /funnels", () => {
    expect(NAV_ITEMS).toContainEqual({ label: "Funnels", href: "/funnels" });
  });

  it("includes Users linking to /users", () => {
    expect(NAV_ITEMS).toContainEqual({ label: "Users", href: "/users" });
  });

  it("contains items with label and href string fields only", () => {
    for (const item of NAV_ITEMS) {
      expect(typeof item.label).toBe("string");
      expect(typeof item.href).toBe("string");
      expect(item.label.length).toBeGreaterThan(0);
      expect(item.href.startsWith("/")).toBe(true);
    }
  });

  it("has all hrefs unique", () => {
    const hrefs = NAV_ITEMS.map((i) => i.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});

// ---------------------------------------------------------------------------
// isActiveRoute
// ---------------------------------------------------------------------------

describe("isActiveRoute", () => {
  it("returns true when pathname exactly matches href", () => {
    expect(isActiveRoute("/events", "/events")).toBe(true);
  });

  it("returns true when pathname starts with href (nested route)", () => {
    expect(isActiveRoute("/events/detail", "/events")).toBe(true);
  });

  it("returns false when pathname does not match href", () => {
    expect(isActiveRoute("/insights", "/events")).toBe(false);
  });

  it("returns false when pathname is empty", () => {
    expect(isActiveRoute("", "/events")).toBe(false);
  });

  it("returns true for /insights when pathname is /insights", () => {
    expect(isActiveRoute("/insights", "/insights")).toBe(true);
  });

  it("returns true for /funnels when pathname is /funnels", () => {
    expect(isActiveRoute("/funnels", "/funnels")).toBe(true);
  });

  it("returns true for /users when pathname is /users", () => {
    expect(isActiveRoute("/users", "/users")).toBe(true);
  });

  it("returns false when a different section is active", () => {
    expect(isActiveRoute("/funnels", "/events")).toBe(false);
    expect(isActiveRoute("/users", "/insights")).toBe(false);
    expect(isActiveRoute("/events", "/users")).toBe(false);
  });

  it("returns false when pathname is null-ish (empty string)", () => {
    // Guards against undefined/null coerced to empty string
    expect(isActiveRoute("", "/insights")).toBe(false);
  });
});
