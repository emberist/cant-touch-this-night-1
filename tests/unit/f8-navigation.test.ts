/**
 * F8 — Navigation and page structure unit tests (Vitest).
 *
 * Verifies that src/components/sidebar.tsx exports:
 *   - NAV_ITEMS: array with exactly 4 items, each with {label, href}, covering
 *     the 4 required routes (/events, /insights, /funnels, /users) with the
 *     labels mandated by the spec ("Event Explorer", "Insights", "Funnels", "Users")
 *   - isActiveRoute(pathname, href): pure function implementing the
 *     pathname.startsWith(href) active-detection logic described in F8-plan.md
 *
 * These tests will error until the generator creates src/components/sidebar.tsx
 * and exports the expected symbols — that is expected and correct.
 *
 * Integration/HTTP criteria are NOT covered here (see handoff file).
 *
 * Test runner: pnpm test  |  pnpm vitest run tests/unit/f8-navigation.test.ts
 *
 * Sprint contract criteria covered:
 *   - sidebar.tsx exports NAV_ITEMS array with 4 items
 *   - Each NAV_ITEMS entry has label (string) and href (string)
 *   - /events item has label matching "Event Explorer"
 *   - /insights item has label matching "Insights"
 *   - /funnels item has label matching "Funnels"
 *   - /users item has label matching "Users"
 *   - isActiveRoute: exact match returns true
 *   - isActiveRoute: nested path (startsWith) returns true
 *   - isActiveRoute: non-matching path returns false
 *   - isActiveRoute: root "/" does not match /events (no false positive)
 */

import { describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock next/navigation BEFORE any module that imports it is loaded.
// vi.mock is hoisted by Vitest so this executes before the import statements.
// ---------------------------------------------------------------------------
vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/events"),
  redirect: vi.fn(),
}));

// Mock next/link so importing sidebar.tsx in a Node environment does not fail.
vi.mock("next/link", () => ({
  default: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Imports — will fail (as expected) until the generator creates sidebar.tsx.
// The named exports NAV_ITEMS and isActiveRoute must be created by F8.
// ---------------------------------------------------------------------------
import { NAV_ITEMS, isActiveRoute } from "@/components/sidebar";

// ─── NAV_ITEMS — shape and required routes ───────────────────────────────────

describe("NAV_ITEMS", () => {
  it("is exported as an array", () => {
    expect(Array.isArray(NAV_ITEMS)).toBe(true);
  });

  it("has exactly 4 navigation items", () => {
    expect(NAV_ITEMS).toHaveLength(4);
  });

  it("every item has a string label property", () => {
    for (const item of NAV_ITEMS) {
      expect(item).toHaveProperty("label");
      expect(typeof item.label).toBe("string");
      expect(item.label.length).toBeGreaterThan(0);
    }
  });

  it("every item has a string href property", () => {
    for (const item of NAV_ITEMS) {
      expect(item).toHaveProperty("href");
      expect(typeof item.href).toBe("string");
      expect(item.href.startsWith("/")).toBe(true);
    }
  });

  it("includes an item with href /events", () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(hrefs).toContain("/events");
  });

  it("includes an item with href /insights", () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(hrefs).toContain("/insights");
  });

  it("includes an item with href /funnels", () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(hrefs).toContain("/funnels");
  });

  it("includes an item with href /users", () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(hrefs).toContain("/users");
  });

  it('/events item label matches "Event Explorer" (case-insensitive)', () => {
    const item = NAV_ITEMS.find((n) => n.href === "/events");
    expect(item).toBeDefined();
    expect(item?.label).toMatch(/event explorer/i);
  });

  it('/insights item label matches "Insights" (case-insensitive)', () => {
    const item = NAV_ITEMS.find((n) => n.href === "/insights");
    expect(item).toBeDefined();
    expect(item?.label).toMatch(/insights/i);
  });

  it('/funnels item label matches "Funnels" (case-insensitive)', () => {
    const item = NAV_ITEMS.find((n) => n.href === "/funnels");
    expect(item).toBeDefined();
    expect(item?.label).toMatch(/funnels/i);
  });

  it('/users item label matches "Users" (case-insensitive)', () => {
    const item = NAV_ITEMS.find((n) => n.href === "/users");
    expect(item).toBeDefined();
    expect(item?.label).toMatch(/users/i);
  });

  it("all hrefs are distinct (no duplicates)", () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    const unique = new Set(hrefs);
    expect(unique.size).toBe(NAV_ITEMS.length);
  });
});

// ─── isActiveRoute — pathname.startsWith(href) logic ─────────────────────────

describe("isActiveRoute", () => {
  it("returns true for an exact pathname match", () => {
    expect(isActiveRoute("/events", "/events")).toBe(true);
  });

  it("returns true when pathname is a nested path under href (startsWith behaviour)", () => {
    expect(isActiveRoute("/events/detail/123", "/events")).toBe(true);
  });

  it("returns true for exact /insights match", () => {
    expect(isActiveRoute("/insights", "/insights")).toBe(true);
  });

  it("returns true for exact /funnels match", () => {
    expect(isActiveRoute("/funnels", "/funnels")).toBe(true);
  });

  it("returns true for exact /users match", () => {
    expect(isActiveRoute("/users", "/users")).toBe(true);
  });

  it("returns false when pathname is a completely different route", () => {
    expect(isActiveRoute("/insights", "/events")).toBe(false);
  });

  it("returns false when pathname is /funnels and href is /users", () => {
    expect(isActiveRoute("/funnels", "/users")).toBe(false);
  });

  it("returns false when pathname is root '/' and href is /events", () => {
    // Ensures the root URL does not falsely activate any nav item.
    expect(isActiveRoute("/", "/events")).toBe(false);
  });

  it("returns false when pathname is root '/' and href is /insights", () => {
    expect(isActiveRoute("/", "/insights")).toBe(false);
  });

  it("returns a boolean (does not throw for any input)", () => {
    expect(typeof isActiveRoute("/anything", "/events")).toBe("boolean");
    expect(typeof isActiveRoute("", "/events")).toBe("boolean");
  });
});
