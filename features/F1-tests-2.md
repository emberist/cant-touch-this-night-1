# F1 Tests Sprint 2 — 2026-04-14

## Test framework

Same as Sprint 1: **compile-time TypeScript assertions** via `pnpm typecheck` (tsc).
No runtime test runner exists in this project.

**Test runner command:** `pnpm typecheck`

Expected outcome **before** implementation: `error TS2307: Cannot find module '@/lib/constants'`
Expected outcome **after** correct implementation: tsc exits 0, 0 errors

---

## Test files written

| File | Criteria covered |
|------|-----------------|
| `tests/unit/f1-constants.ts` | All 7 shared constants — existence, types, exact spec-mandated values, `as const` enforcement on presets |

---

## Sprint contract criteria covered

| Criterion | Test file | Test / assertion |
|-----------|-----------|-----------------|
| `constants.ts` exports `DEFAULT_PAGE_SIZE` | `f1-constants.ts` | `const _defaultPageSizeIsNumber: number = DEFAULT_PAGE_SIZE` — compile error if not exported |
| `DEFAULT_PAGE_SIZE` is a number type | `f1-constants.ts` | Same assertion — type-checks the value against `number` |
| `constants.ts` exports `MAX_PAGE_SIZE` | `f1-constants.ts` | `const _maxPageSizeIsNumber: number = MAX_PAGE_SIZE` |
| `MAX_PAGE_SIZE` is a number type | `f1-constants.ts` | Same assertion |
| `constants.ts` exports `DEFAULT_DATE_RANGE_DAYS` = 30 | `f1-constants.ts` | `const _defaultDateRangeIs30: 30 = DEFAULT_DATE_RANGE_DAYS` — fails if value ≠ 30 or declared with `: number` annotation |
| `constants.ts` exports `FUNNEL_MIN_STEPS` = 2 | `f1-constants.ts` | `const _funnelMinStepsIs2: 2 = FUNNEL_MIN_STEPS` — spec: "min 2, max 5" |
| `constants.ts` exports `FUNNEL_MAX_STEPS` = 5 | `f1-constants.ts` | `const _funnelMaxStepsIs5: 5 = FUNNEL_MAX_STEPS` |
| `constants.ts` exports `BREAKDOWN_TOP_N` | `f1-constants.ts` | `const _breakdownTopNIsNumber: number = BREAKDOWN_TOP_N` |
| `DATE_RANGE_PRESETS` contains 7 | `f1-constants.ts` | `const _presetsContain7: 7 extends DateRangePresetValue ? true : never = true` |
| `DATE_RANGE_PRESETS` contains 30 | `f1-constants.ts` | `const _presetsContain30: 30 extends DateRangePresetValue ? true : never = true` |
| `DATE_RANGE_PRESETS` contains 90 | `f1-constants.ts` | `const _presetsContain90: 90 extends DateRangePresetValue ? true : never = true` |
| `DATE_RANGE_PRESETS` declared with `as const` (literal types, not `number[]`) | `f1-constants.ts` | `type AssertNarrowPresets = 999 extends DateRangePresetValue ? never : true; const _presetsAreNarrow: AssertNarrowPresets = true` — if element type is `number`, `999 extends number` is `true`, making the type `never` and causing a compile error |

---

## Notes on exact-value assertions

The assertions `const _: 30 = DEFAULT_DATE_RANGE_DAYS`, `const _: 2 = FUNNEL_MIN_STEPS`,
and `const _: 5 = FUNNEL_MAX_STEPS` rely on TypeScript inferring **literal types** for
`const` declarations (e.g. `export const FUNNEL_MIN_STEPS = 2` gives type `2`, not `number`).

This means:
- If the generator writes `export const FUNNEL_MIN_STEPS = 2;` (no annotation) → test passes ✅
- If the generator writes `export const FUNNEL_MIN_STEPS: number = 2;` → test fails ❌

Both failures are intentional: explicit `: number` annotations destroy the literal-type
information that downstream consumers (UI, validation) need. The tests enforce best practice.

---

## Integration gaps

Criteria that require shell commands, file-existence checks, or end-to-end tooling —
not expressible as compile-time TypeScript unit tests:

| Criterion | Reason unit testing is not applicable |
|-----------|--------------------------------------|
| `pnpm lint` exits 0 (full repo) | Biome static analysis tool run. Requires two complementary fixes: (1) add `.claude/` and `features/` to `biome.json` `"files.ignore"` to suppress formatter errors on non-source files; (2) run `pnpm biome check --write tests/unit/` to auto-sort import declarations in the Sprint 1 test files. Neither fix is verifiable as a unit test. |
| `pnpm build` exits 0 | Next.js bundler run — not a unit test |
| `src/lib/constants.ts` file exists on disk | File-existence check: `ls src/lib/constants.ts` |
| `pnpm typecheck` exits 0 after implementation | Whole-project build check — the constants test file above is the proxy criterion; it will fail until the file is created |
| No `any` / no `unknown` on public fields | Enforced by `tsconfig.json` `"strict": true`; not a unit-level assertion |

---

## How to run

```bash
# Run all compile-time type tests (including the new constants test)
pnpm typecheck

# Expected before implementation:
#   error TS2307: Cannot find module '@/lib/constants' or its type declarations.
#
# Expected after correct implementation:
#   tsc exits 0, 0 errors
#
# Wrong value example (FUNNEL_MIN_STEPS = 3 instead of 2):
#   error TS2322: Type '3' is not assignable to type '2'.
#
# Missing as const example (DATE_RANGE_PRESETS = [7, 30, 90] without as const):
#   error TS2322: Type 'never' is not assignable to type 'true'.
```
