/**
 * F1 — Shared constants compile-time assertions (Sprint 2).
 *
 * Compile-time unit tests verifying that `src/lib/constants.ts` exists and
 * exports the constants required by the Task 2 spec (Core Data Contracts).
 *
 * Tests pass or fail at `pnpm typecheck` time. Each assertion is a TypeScript
 * expression that produces a type error until the constants file is implemented
 * with the correct values and types.
 *
 * Criteria covered:
 *   - constants.ts exports DEFAULT_PAGE_SIZE (number)
 *   - constants.ts exports MAX_PAGE_SIZE (number)
 *   - constants.ts exports DEFAULT_DATE_RANGE_DAYS = 30 (spec: "Default date range (30 days)")
 *   - constants.ts exports FUNNEL_MIN_STEPS = 2 (spec: "min 2, max 5")
 *   - constants.ts exports FUNNEL_MAX_STEPS = 5 (spec: "min 2, max 5")
 *   - constants.ts exports BREAKDOWN_TOP_N (number)
 *   - constants.ts exports DATE_RANGE_PRESETS with `as const` containing 7, 30, and 90
 */

import {
  BREAKDOWN_TOP_N,
  type DATE_RANGE_PRESETS,
  DEFAULT_DATE_RANGE_DAYS,
  DEFAULT_PAGE_SIZE,
  FUNNEL_MAX_STEPS,
  FUNNEL_MIN_STEPS,
  MAX_PAGE_SIZE,
} from "@/lib/constants";

// ─── DEFAULT_PAGE_SIZE ────────────────────────────────────────────────────────

// Must be a number (used as the default limit for paginated API responses)
const _defaultPageSizeIsNumber: number = DEFAULT_PAGE_SIZE;

// ─── MAX_PAGE_SIZE ────────────────────────────────────────────────────────────

// Must be a number (upper bound enforced on all paginated endpoints)
const _maxPageSizeIsNumber: number = MAX_PAGE_SIZE;

// ─── DEFAULT_DATE_RANGE_DAYS ──────────────────────────────────────────────────

// Spec requirement: "Default date range (30 days)". Exact literal value required.
// TypeScript infers a literal type for untyped `const` declarations, so this
// assertion compiles only when the value is exactly 30.
const _defaultDateRangeIs30: 30 = DEFAULT_DATE_RANGE_DAYS;

// ─── FUNNEL_MIN_STEPS ─────────────────────────────────────────────────────────

// Spec requirement: "Funnel step limits (min 2, max 5)". Exact literal required.
const _funnelMinStepsIs2: 2 = FUNNEL_MIN_STEPS;

// ─── FUNNEL_MAX_STEPS ─────────────────────────────────────────────────────────

const _funnelMaxStepsIs5: 5 = FUNNEL_MAX_STEPS;

// ─── BREAKDOWN_TOP_N ──────────────────────────────────────────────────────────

// Must be a number (limits how many property-value series the trends API returns)
const _breakdownTopNIsNumber: number = BREAKDOWN_TOP_N;

// ─── DATE_RANGE_PRESETS ───────────────────────────────────────────────────────

// Spec requirement: "Date range presets (7 days, 30 days, 90 days)".
// The constant MUST be declared with `as const` so TypeScript infers a readonly
// tuple of literals rather than `number[]`. This preserves literal types for
// both the type checks below and for UI consumers that enumerate the options.

type DateRangePresetValue = (typeof DATE_RANGE_PRESETS)[number];

// Each required preset value must appear in the tuple.
// If the value is absent, `V extends DateRangePresetValue` resolves to `never`,
// and the assignment `const _: never = true` produces a compile-time error.
const _presetsContain7: 7 extends DateRangePresetValue ? true : never = true;
const _presetsContain30: 30 extends DateRangePresetValue ? true : never = true;
const _presetsContain90: 90 extends DateRangePresetValue ? true : never = true;

// Verify the constant uses `as const` (i.e. the element type is NOT just `number`).
//
// Reasoning: if DATE_RANGE_PRESETS is `number[]`, then DateRangePresetValue is
// `number`, and `999 extends number ? never : true` evaluates to `never`, making
// the assignment below fail.  If the constant uses `as const`, the element type
// is a union of the literal values (e.g. 7 | 30 | 90), and `999` is not a member,
// so the conditional evaluates to `true` and the assignment compiles.
type AssertNarrowPresets = 999 extends DateRangePresetValue ? never : true;
const _presetsAreNarrow: AssertNarrowPresets = true;

// Export everything to satisfy `isolatedModules` (no dead declarations)
export type { AssertNarrowPresets, DateRangePresetValue };
export {
  _breakdownTopNIsNumber,
  _defaultDateRangeIs30,
  _defaultPageSizeIsNumber,
  _funnelMaxStepsIs5,
  _funnelMinStepsIs2,
  _maxPageSizeIsNumber,
  _presetsAreNarrow,
  _presetsContain30,
  _presetsContain7,
  _presetsContain90,
};
