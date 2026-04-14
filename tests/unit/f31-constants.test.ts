/**
 * F31 — Constants unit tests (Vitest).
 *
 * Verifies that `src/lib/constants.ts` exports MAX_MULTI_EVENTS with the
 * value specified in the F31 sprint contract.
 *
 * These tests will fail until the generator adds MAX_MULTI_EVENTS = 5 to
 * src/lib/constants.ts — that is expected and correct for a TDD workflow.
 *
 * Test runner:
 *   pnpm vitest run tests/unit/f31-constants.test.ts
 *   pnpm vitest run                   (all Vitest tests)
 *
 * Sprint contract criteria covered:
 *   - File src/lib/constants.ts contains MAX_MULTI_EVENTS
 *   - MAX_MULTI_EVENTS equals 5
 *   - MAX_MULTI_EVENTS is a positive integer
 *   - MAX_MULTI_EVENTS equals FUNNEL_MAX_STEPS (both cap out at 5 in the spec)
 */

import { describe, expect, it } from "vitest";
import {
  FUNNEL_MAX_STEPS,
  MAX_MULTI_EVENTS,
} from "@/lib/constants";

describe("MAX_MULTI_EVENTS constant", () => {
  it("MAX_MULTI_EVENTS is defined (exported from constants)", () => {
    expect(MAX_MULTI_EVENTS).toBeDefined();
  });

  it("MAX_MULTI_EVENTS equals 5", () => {
    expect(MAX_MULTI_EVENTS).toBe(5);
  });

  it("MAX_MULTI_EVENTS is a positive integer", () => {
    expect(Number.isInteger(MAX_MULTI_EVENTS)).toBe(true);
    expect(MAX_MULTI_EVENTS).toBeGreaterThan(0);
  });

  it("MAX_MULTI_EVENTS equals FUNNEL_MAX_STEPS (both are 5 per spec)", () => {
    // Both the multi-event selector and funnel steps are capped at 5
    expect(MAX_MULTI_EVENTS).toBe(FUNNEL_MAX_STEPS);
  });
});
