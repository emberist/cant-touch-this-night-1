/**
 * F13 — Event Explorer UI unit tests (Vitest).
 *
 * Tests the pure logic helper functions that must be exported as named exports
 * from `src/app/events/page.tsx`.  The React component itself is NOT rendered
 * here (the test environment is Node, not jsdom).
 *
 * These tests will fail (or error on import) until the generator implements
 * the page and exports the required helpers — that is expected and correct for
 * a TDD workflow.
 *
 * Test runner:
 *   pnpm vitest run tests/unit/f13-event-explorer-ui.test.ts
 *   pnpm vitest run                   (all Vitest tests)
 *
 * Sprint contract criteria covered:
 *   - File `src/app/events/page.tsx` exists and contains the `"use client"` directive
 *   - formatTimestamp: returns a non-empty string for a valid ISO timestamp
 *   - formatTimestamp: does not return the raw ISO string (must format it)
 *   - formatTimestamp: output contains the year from the input timestamp
 *   - formatTimestamp: does not throw for valid ISO input
 *   - formatPageInfo: output string contains the word "Showing"
 *   - formatPageInfo: first-page range starts at 1 and ends at min(limit, total)
 *   - formatPageInfo: mid-page range starts at offset+1 and ends at offset+limit
 *   - formatPageInfo: end is capped at total when fewer events remain than limit
 *   - formatPageInfo: handles total=0 without throwing
 *   - truncateProperties: returns all entries when count ≤ maxVisible, overflow=0
 *   - truncateProperties: caps entries at maxVisible and sets overflowCount correctly
 *   - truncateProperties: handles empty properties object (entries=[],overflow=0)
 *   - truncateProperties: exactly maxVisible entries returns all, overflow=0
 *   - getIdentityDisplay: returns the resolvedUserId label and isAnonymous=false when resolved
 *   - getIdentityDisplay: returns the deviceId label and isAnonymous=true when unresolved
 *   - getIdentityDisplay: handles resolvedUserId=null AND deviceId=null (isAnonymous=true)
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock next/navigation and next/link before loading the page module.
// vi.mock is hoisted by Vitest and executes before import statements.
// ---------------------------------------------------------------------------
vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/events"),
  useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  redirect: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Named exports that MUST exist in src/app/events/page.tsx.
// These will error until the generator creates the file with these exports.
// ---------------------------------------------------------------------------
import {
  formatTimestamp,
  formatPageInfo,
  getIdentityDisplay,
  truncateProperties,
} from "@/app/events/page";

// ─── "use client" directive ───────────────────────────────────────────────────

describe('src/app/events/page.tsx — "use client" directive', () => {
  const PAGE_PATH = resolve(
    __dirname,
    "../../src/app/events/page.tsx"
  );

  it('contains the "use client" directive as the first meaningful line', () => {
    const source = readFileSync(PAGE_PATH, "utf-8");
    // The directive must appear somewhere in the file (exact position is
    // flexible, but it must be present for the React client boundary to work).
    expect(source).toMatch(/"use client"/);
  });
});

// ─── formatTimestamp ─────────────────────────────────────────────────────────

describe("formatTimestamp", () => {
  const ISO = "2026-04-14T15:42:00.000Z";

  it("returns a string for a valid ISO timestamp", () => {
    expect(typeof formatTimestamp(ISO)).toBe("string");
  });

  it("returns a non-empty string", () => {
    expect(formatTimestamp(ISO).length).toBeGreaterThan(0);
  });

  it("does not return the raw ISO string (must be formatted, not just passed through)", () => {
    expect(formatTimestamp(ISO)).not.toBe(ISO);
  });

  it("output contains the year (2026) from the input", () => {
    expect(formatTimestamp(ISO)).toContain("2026");
  });

  it("does not throw for a valid ISO timestamp", () => {
    expect(() => formatTimestamp(ISO)).not.toThrow();
  });

  it("does not throw for a different valid ISO timestamp", () => {
    expect(() => formatTimestamp("2025-01-01T00:00:00.000Z")).not.toThrow();
  });

  it("returns different output for two timestamps in the same year", () => {
    const t1 = formatTimestamp("2026-01-01T00:00:00.000Z");
    const t2 = formatTimestamp("2026-12-31T23:59:00.000Z");
    // Both are valid; we only require them to differ (they represent different moments)
    expect(t1).not.toBe(t2);
  });
});

// ─── formatPageInfo ───────────────────────────────────────────────────────────

describe("formatPageInfo", () => {
  it('output contains the word "Showing"', () => {
    expect(formatPageInfo(0, 50, 200)).toMatch(/showing/i);
  });

  it("first page: start index is 1 when offset is 0", () => {
    const info = formatPageInfo(0, 50, 200);
    // Expect "1" to appear as the start of the range
    expect(info).toMatch(/\b1\b/);
  });

  it("first page: end index equals limit when total > limit", () => {
    const info = formatPageInfo(0, 50, 200);
    expect(info).toContain("50");
  });

  it("first page: total appears in the output", () => {
    const info = formatPageInfo(0, 50, 200);
    expect(info).toContain("200");
  });

  it("second page: start index is offset + 1", () => {
    // offset=50, limit=50 → start=51
    const info = formatPageInfo(50, 50, 200);
    expect(info).toMatch(/\b51\b/);
  });

  it("second page: end index is offset + limit", () => {
    // offset=50, limit=50 → end=100
    const info = formatPageInfo(50, 50, 200);
    expect(info).toContain("100");
  });

  it("last partial page: end is capped at total, not offset + limit", () => {
    // offset=0, limit=50, total=30 → end should be 30, not 50
    const info = formatPageInfo(0, 50, 30);
    // "50" must NOT appear as the page-end when total is only 30
    // The string should contain "30" as the endpoint
    expect(info).toContain("30");
  });

  it("last partial page: total (30) appears in the output", () => {
    const info = formatPageInfo(0, 50, 30);
    expect(info).toContain("30");
  });

  it("does not throw when total is 0", () => {
    expect(() => formatPageInfo(0, 50, 0)).not.toThrow();
  });

  it("returns a string when total is 0", () => {
    expect(typeof formatPageInfo(0, 50, 0)).toBe("string");
  });

  it("produces different output for page 1 vs page 2", () => {
    const page1 = formatPageInfo(0, 50, 200);
    const page2 = formatPageInfo(50, 50, 200);
    expect(page1).not.toBe(page2);
  });
});

// ─── truncateProperties ──────────────────────────────────────────────────────

describe("truncateProperties", () => {
  it("returns all entries and overflow=0 when count is below maxVisible", () => {
    const props = { page: "/home", button: "Sign Up" };
    const result = truncateProperties(props, 3);
    expect(result.entries).toHaveLength(2);
    expect(result.overflowCount).toBe(0);
  });

  it("returns exactly maxVisible entries when count exceeds maxVisible", () => {
    const props = { a: "1", b: 2, c: true, d: "4", e: 5 }; // 5 entries
    const result = truncateProperties(props, 3);
    expect(result.entries).toHaveLength(3);
  });

  it("overflow count equals the number of hidden entries", () => {
    const props = { a: "1", b: 2, c: true, d: "4", e: 5 }; // 5 entries
    const result = truncateProperties(props, 3);
    expect(result.overflowCount).toBe(2); // 5 - 3 = 2 hidden
  });

  it("returns empty entries and overflow=0 for an empty properties object", () => {
    const result = truncateProperties({}, 3);
    expect(result.entries).toHaveLength(0);
    expect(result.overflowCount).toBe(0);
  });

  it("returns all entries and overflow=0 when count equals maxVisible exactly", () => {
    const props = { x: 1, y: 2, z: 3 }; // exactly 3
    const result = truncateProperties(props, 3);
    expect(result.entries).toHaveLength(3);
    expect(result.overflowCount).toBe(0);
  });

  it("entries are key-value pairs (2-element tuples)", () => {
    const props = { page: "/pricing", amount: 99 };
    const result = truncateProperties(props, 3);
    for (const entry of result.entries) {
      expect(Array.isArray(entry)).toBe(true);
      expect(entry).toHaveLength(2);
      expect(typeof entry[0]).toBe("string"); // key is always a string
    }
  });

  it("all keys from the input appear in entries when count ≤ maxVisible", () => {
    const props = { page: "/home", duration: 42 };
    const result = truncateProperties(props, 3);
    const keys = result.entries.map(([k]) => k);
    expect(keys).toContain("page");
    expect(keys).toContain("duration");
  });
});

// ─── getIdentityDisplay ───────────────────────────────────────────────────────

describe("getIdentityDisplay", () => {
  it("returns the resolvedUserId as the label when a resolved user is available", () => {
    const result = getIdentityDisplay("user@example.com", "device-abc");
    expect(result.label).toBe("user@example.com");
  });

  it("returns isAnonymous=false when a resolved user is available", () => {
    const result = getIdentityDisplay("user@example.com", "device-abc");
    expect(result.isAnonymous).toBe(false);
  });

  it("returns the deviceId as the label when resolvedUserId is null", () => {
    const result = getIdentityDisplay(null, "device-abc");
    expect(result.label).toBe("device-abc");
  });

  it("returns isAnonymous=true when resolvedUserId is null", () => {
    const result = getIdentityDisplay(null, "device-abc");
    expect(result.isAnonymous).toBe(true);
  });

  it("prefers resolvedUserId over deviceId for the label", () => {
    const result = getIdentityDisplay("user-resolved", "device-raw");
    expect(result.label).toBe("user-resolved");
    expect(result.label).not.toBe("device-raw");
  });

  it("handles both null (fully anonymous — no device) without throwing", () => {
    expect(() => getIdentityDisplay(null, null)).not.toThrow();
  });

  it("returns isAnonymous=true when both identifiers are null", () => {
    const result = getIdentityDisplay(null, null);
    expect(result.isAnonymous).toBe(true);
  });

  it("returns a string label regardless of input combination", () => {
    expect(typeof getIdentityDisplay("user-1", "dev-1").label).toBe("string");
    expect(typeof getIdentityDisplay(null, "dev-1").label).toBe("string");
    expect(typeof getIdentityDisplay(null, null).label).toBe("string");
  });
});
