# F1 Eval Sprint 2 — 2026-04-14

## Tests written

No new test files were written. All sprint contract criteria were covered either by:
- **Pre-written compile-time unit tests** (Sprint 1 + Sprint 2 test files) — run via `pnpm typecheck`
- **Command-level checks** run directly during evaluation

Integration gaps from `F1-tests-2.md` were verified by running the listed commands, not by writing new test files — this is correct per the integration-gap section in that file.

E2e tests: **not warranted**. F1 introduces no new pages, routes, or user-facing flows. Playwright infrastructure exists in the project but has nothing to test here.

---

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| `pnpm typecheck` exits 0 | exit 0 | exit 0 (0 errors) | ✅ |
| `pnpm lint` exits 0 | exit 0 | exit 0 ("Checked 23 files. No fixes applied.") | ✅ |
| `pnpm build` exits 0 | exit 0 | exit 0 (Next.js 16.2.3 compiled successfully) | ✅ |
| `src/lib/constants.ts` exists | file present | `-rw-r--r-- 275 bytes` | ✅ |
| `DEFAULT_PAGE_SIZE` exported (number) | number | `50` (literal type, no annotation) | ✅ |
| `MAX_PAGE_SIZE` exported (number) | number | `500` (literal type, no annotation) | ✅ |
| `DEFAULT_DATE_RANGE_DAYS` = 30 (exact literal) | `30` | `30` (no `: number` annotation → literal type `30`) | ✅ |
| `FUNNEL_MIN_STEPS` = 2 (exact literal) | `2` | `2` (no `: number` annotation → literal type `2`) | ✅ |
| `FUNNEL_MAX_STEPS` = 5 (exact literal) | `5` | `5` (no `: number` annotation → literal type `5`) | ✅ |
| `BREAKDOWN_TOP_N` exported (number) | number | `10` (literal type) | ✅ |
| `DATE_RANGE_PRESETS` with `as const` containing 7, 30, 90 | `[7, 30, 90] as const` | `[7, 30, 90] as const` — narrow union type verified by `_presetsAreNarrow` assertion | ✅ |
| `src/lib/types/domain.ts` exports `Event`, `IdentityMapping`, `UserProfile` | all 3 present | all 3 present, verified by type-check | ✅ |
| `src/lib/types/api.ts` exports all 22 required API shapes | 22 exports | all present (verified via `f1-api-types.ts` compile-time assertions) | ✅ |
| `src/lib/types/index.ts` barrel re-exports both modules | re-exports domain + api | verified via `f1-barrel-exports.ts` — all 26 types importable from `@/lib/types` | ✅ |
| No `any` / `unknown` on public fields | 0 occurrences | grep on `src/lib/types/` + `src/lib/constants.ts` returned empty; `tsconfig.json` has `"strict": true` | ✅ |
| All Sprint 1 criteria still hold | unchanged | type/lint/build all pass; Sprint 1 test files unchanged | ✅ |

---

## Score: 10/10

## Verdict: APPROVED

## Notes

- All constants use bare literal declaration (`export const X = value`) rather than `export const X: number = value`. This is intentional and correct: it preserves the literal type for downstream consumers that use `satisfies` or narrowing, as documented in `F1-tests-2.md`.
- `biome.json` correctly excludes `.claude/` and `features/` from lint checks, preventing formatter noise from non-source files.
- The `as const` assertion on `DATE_RANGE_PRESETS` is verified by the negative-width check (`999 extends DateRangePresetValue ? never : true`) in `f1-constants.ts` — a clever and correct approach.
- No spec ambiguities encountered. The shapes exactly match the Task 2 requirements.
