/**
 * F2 — Shared constants runtime assertions (Vitest).
 *
 * Verifies that `src/lib/constants.ts` exports all spec-required constants
 * with the exact values mandated by the sprint contract. These tests
 * complement the compile-time type assertions in `f1-constants.ts` by
 * checking runtime values that TypeScript literal inference cannot fully
 * enforce (e.g. BREAKDOWN_TOP_N exact value, relational invariants).
 *
 * Test runner: `pnpm vitest run tests/unit/f2-constants.test.ts`
 *              or `pnpm vitest run` (all Vitest tests)
 *
 * Sprint contract criteria covered:
 *   - DEFAULT_PAGE_SIZE is exported and equals 50
 *   - MAX_PAGE_SIZE is exported and equals 500
 *   - DEFAULT_DATE_RANGE_DAYS is exported and equals 30
 *   - FUNNEL_MIN_STEPS is exported and equals 2
 *   - FUNNEL_MAX_STEPS is exported and equals 5
 *   - BREAKDOWN_TOP_N is exported and equals 10
 *   - DATE_RANGE_PRESETS is exported and contains 7, 30, and 90
 *   - Sensible-default invariants (DEFAULT_PAGE_SIZE < MAX_PAGE_SIZE,
 *     FUNNEL_MIN_STEPS < FUNNEL_MAX_STEPS,
 *     DATE_RANGE_PRESETS includes DEFAULT_DATE_RANGE_DAYS)
 */

import { describe, expect, it } from "vitest";
import {
  BREAKDOWN_TOP_N,
  DATE_RANGE_PRESETS,
  DEFAULT_DATE_RANGE_DAYS,
  DEFAULT_PAGE_SIZE,
  FUNNEL_MAX_STEPS,
  FUNNEL_MIN_STEPS,
  MAX_PAGE_SIZE,
} from "@/lib/constants";

// ─── Pagination ──────────────────────────────────────────────────────────────

describe("pagination constants", () => {
  it("DEFAULT_PAGE_SIZE equals 50", () => {
    expect(DEFAULT_PAGE_SIZE).toBe(50);
  });

  it("MAX_PAGE_SIZE equals 500", () => {
    expect(MAX_PAGE_SIZE).toBe(500);
  });

  it("DEFAULT_PAGE_SIZE is strictly less than MAX_PAGE_SIZE", () => {
    expect(DEFAULT_PAGE_SIZE).toBeLessThan(MAX_PAGE_SIZE);
  });
});

// ─── Date range ──────────────────────────────────────────────────────────────

describe("date range constants", () => {
  it("DEFAULT_DATE_RANGE_DAYS equals 30", () => {
    expect(DEFAULT_DATE_RANGE_DAYS).toBe(30);
  });

  it("DATE_RANGE_PRESETS includes 7", () => {
    expect(Array.from(DATE_RANGE_PRESETS)).toContain(7);
  });

  it("DATE_RANGE_PRESETS includes 30", () => {
    expect(Array.from(DATE_RANGE_PRESETS)).toContain(30);
  });

  it("DATE_RANGE_PRESETS includes 90", () => {
    expect(Array.from(DATE_RANGE_PRESETS)).toContain(90);
  });

  it("DATE_RANGE_PRESETS includes DEFAULT_DATE_RANGE_DAYS (the default is one of the presets)", () => {
    expect(Array.from(DATE_RANGE_PRESETS)).toContain(DEFAULT_DATE_RANGE_DAYS);
  });
});

// ─── Funnel step limits ───────────────────────────────────────────────────────

describe("funnel step limit constants", () => {
  it("FUNNEL_MIN_STEPS equals 2", () => {
    expect(FUNNEL_MIN_STEPS).toBe(2);
  });

  it("FUNNEL_MAX_STEPS equals 5", () => {
    expect(FUNNEL_MAX_STEPS).toBe(5);
  });

  it("FUNNEL_MIN_STEPS is strictly less than FUNNEL_MAX_STEPS", () => {
    expect(FUNNEL_MIN_STEPS).toBeLessThan(FUNNEL_MAX_STEPS);
  });
});

// ─── Breakdown ───────────────────────────────────────────────────────────────

describe("breakdown constants", () => {
  it("BREAKDOWN_TOP_N equals 10", () => {
    expect(BREAKDOWN_TOP_N).toBe(10);
  });
});
