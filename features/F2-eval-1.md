# F2 Eval Sprint 1 — 2026-04-14

## Tests written

No new test files written by the evaluator. The integration gaps identified in `F2-tests-1.md` (typecheck, lint, build) are toolchain-execution checks — not expressible as automated test files. They were verified by running the commands directly (see Sprint contract results below).

**E2e decision:** Playwright is present (`@playwright/test` in devDependencies, `playwright.config.ts` exists), but F2 introduces no new page, route, or user-facing flow — only module-level constants. E2e tests are not warranted.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| File check: `src/lib/constants.ts` exports `DEFAULT_PAGE_SIZE` | exported, value 50 | exported, value 50 | ✅ |
| File check: `src/lib/constants.ts` exports `MAX_PAGE_SIZE` | exported, value 500 | exported, value 500 | ✅ |
| File check: `src/lib/constants.ts` exports `DEFAULT_DATE_RANGE_DAYS` | exported, value 30 | exported, value 30 | ✅ |
| File check: `src/lib/constants.ts` exports `FUNNEL_MIN_STEPS` | exported, value 2 | exported, value 2 | ✅ |
| File check: `src/lib/constants.ts` exports `FUNNEL_MAX_STEPS` | exported, value 5 | exported, value 5 | ✅ |
| File check: `src/lib/constants.ts` exports `BREAKDOWN_TOP_N` | exported, value 10 | exported, value 10 | ✅ |
| File check: `src/lib/constants.ts` exports `DATE_RANGE_PRESETS` | exported, `[7, 30, 90] as const` | exported, `[7, 30, 90] as const` | ✅ |
| Test suite 0 failures | 0 failures | 12 passed, 0 failed | ✅ |
| `pnpm typecheck` exits 0 | exit 0 | exit 0, no type errors | ✅ |
| `pnpm lint` exits 0 | exit 0 | exit 0, 25 files checked, no fixes | ✅ |
| `pnpm build` exits 0 | exit 0 | exit 0, Next.js 16.2.3 build succeeded | ✅ |

## Score: 10/10

## Verdict: APPROVED

## Notes

- `src/lib/constants.ts` is a 7-line file; all required constants were already present from F1. F2 was correctly scoped as a verification-only task.
- `@/lib/constants` path alias is confirmed working: tsconfig.json maps `@/*` → `./src/*`, and Vitest resolves the same alias via its own config. The Vitest import succeeding is sufficient proof.
- The F1 compile-time assertions in `tests/unit/f1-constants.ts` cover literal-type checks (`30`, `2`, `5`, `as const` narrowing) that complement the Vitest runtime value assertions — no gaps in coverage.
