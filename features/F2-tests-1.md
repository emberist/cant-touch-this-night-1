# F2 Tests Sprint 1 — 2026-04-14

## Test framework

The project uses two complementary mechanisms:

| Mechanism | Runner | Scope |
|-----------|--------|-------|
| Compile-time TypeScript assertions (`satisfies`, literal types) | `pnpm typecheck` | Type shapes, literal values inferable at compile time |
| Vitest runtime tests | `pnpm vitest run` | Exact numeric values, relational invariants, array membership |

The F1 test file `tests/unit/f1-constants.ts` already covers the
compile-time type assertions for this feature's constants (presence,
narrowed literal types for `DEFAULT_DATE_RANGE_DAYS`, `FUNNEL_MIN_STEPS`,
`FUNNEL_MAX_STEPS`, and `as const` narrowing for `DATE_RANGE_PRESETS`).

F2 adds Vitest runtime tests for the exact value assertions and
invariant checks that the compile-time approach cannot express for
`DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`, and `BREAKDOWN_TOP_N` (which are
typed as `number`, not as literal types in the current implementation).

## Test files written

| File | Criteria covered |
|------|-----------------|
| `tests/unit/f2-constants.test.ts` | `DEFAULT_PAGE_SIZE` = 50, `MAX_PAGE_SIZE` = 500, `DEFAULT_DATE_RANGE_DAYS` = 30, `FUNNEL_MIN_STEPS` = 2, `FUNNEL_MAX_STEPS` = 5, `BREAKDOWN_TOP_N` = 10, `DATE_RANGE_PRESETS` contains 7/30/90, relational invariants |

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| `DEFAULT_PAGE_SIZE` exported with value 50 | `f2-constants.test.ts` | `DEFAULT_PAGE_SIZE equals 50` |
| `MAX_PAGE_SIZE` exported with value 500 | `f2-constants.test.ts` | `MAX_PAGE_SIZE equals 500` |
| `DEFAULT_PAGE_SIZE < MAX_PAGE_SIZE` (sensible default) | `f2-constants.test.ts` | `DEFAULT_PAGE_SIZE is strictly less than MAX_PAGE_SIZE` |
| `DEFAULT_DATE_RANGE_DAYS` exported with value 30 | `f2-constants.test.ts` | `DEFAULT_DATE_RANGE_DAYS equals 30` |
| `DATE_RANGE_PRESETS` contains 7 | `f2-constants.test.ts` | `DATE_RANGE_PRESETS includes 7` |
| `DATE_RANGE_PRESETS` contains 30 | `f2-constants.test.ts` | `DATE_RANGE_PRESETS includes 30` |
| `DATE_RANGE_PRESETS` contains 90 | `f2-constants.test.ts` | `DATE_RANGE_PRESETS includes 90` |
| `DATE_RANGE_PRESETS` includes `DEFAULT_DATE_RANGE_DAYS` | `f2-constants.test.ts` | `DATE_RANGE_PRESETS includes DEFAULT_DATE_RANGE_DAYS` |
| `FUNNEL_MIN_STEPS` exported with value 2 | `f2-constants.test.ts` | `FUNNEL_MIN_STEPS equals 2` |
| `FUNNEL_MAX_STEPS` exported with value 5 | `f2-constants.test.ts` | `FUNNEL_MAX_STEPS equals 5` |
| `FUNNEL_MIN_STEPS < FUNNEL_MAX_STEPS` (sensible default) | `f2-constants.test.ts` | `FUNNEL_MIN_STEPS is strictly less than FUNNEL_MAX_STEPS` |
| `BREAKDOWN_TOP_N` exported with value 10 | `f2-constants.test.ts` | `BREAKDOWN_TOP_N equals 10` |

### Compile-time criteria already covered by F1

These criteria are satisfied by the existing `tests/unit/f1-constants.ts`
(run via `pnpm typecheck`) and are not duplicated here:

| Criterion | Existing test | Assertion |
|-----------|---------------|-----------|
| `DEFAULT_PAGE_SIZE` is a `number` | `f1-constants.ts` | `const _defaultPageSizeIsNumber: number = DEFAULT_PAGE_SIZE` |
| `MAX_PAGE_SIZE` is a `number` | `f1-constants.ts` | `const _maxPageSizeIsNumber: number = MAX_PAGE_SIZE` |
| `DEFAULT_DATE_RANGE_DAYS` is exactly `30` (literal type) | `f1-constants.ts` | `const _defaultDateRangeIs30: 30 = DEFAULT_DATE_RANGE_DAYS` |
| `FUNNEL_MIN_STEPS` is exactly `2` (literal type) | `f1-constants.ts` | `const _funnelMinStepsIs2: 2 = FUNNEL_MIN_STEPS` |
| `FUNNEL_MAX_STEPS` is exactly `5` (literal type) | `f1-constants.ts` | `const _funnelMaxStepsIs5: 5 = FUNNEL_MAX_STEPS` |
| `BREAKDOWN_TOP_N` is a `number` | `f1-constants.ts` | `const _breakdownTopNIsNumber: number = BREAKDOWN_TOP_N` |
| `DATE_RANGE_PRESETS` uses `as const` (narrow tuple) | `f1-constants.ts` | `_presetsAreNarrow` conditional type guard |
| `DATE_RANGE_PRESETS` element type contains 7, 30, 90 | `f1-constants.ts` | `_presetsContain7`, `_presetsContain30`, `_presetsContain90` |

## How to run

```bash
# Runtime value tests (Vitest)
pnpm vitest run tests/unit/f2-constants.test.ts

# Compile-time type tests (covers the compile-time criteria above)
pnpm typecheck
```

## Integration gaps

Criteria that require toolchain execution — not expressible as unit tests:

| Criterion | Reason unit testing is not applicable |
|-----------|--------------------------------------|
| `pnpm typecheck` exits 0 | Whole-project `tsc --noEmit` run; the type assertion files are the proxy for this |
| `pnpm lint` exits 0 | Biome static analysis tool; not a runtime assertion |
| `pnpm build` exits 0 | Next.js bundler run; requires the full build pipeline |
| Constants referenceable via `@/lib/constants` path alias | Verified indirectly: if the alias or file were missing, all Vitest imports would fail at module resolution |
