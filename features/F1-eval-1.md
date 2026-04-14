# F1 Eval Sprint 1 — 2026-04-14

## Tests written

No new test files written — all integration-gap criteria are shell-command checks, not code-based assertions. The integration gaps listed in `F1-tests-1.md` are:

| Criterion | Verification method used |
|-----------|--------------------------|
| `pnpm typecheck` exits 0 | Ran command directly — exit 0 ✅ |
| `pnpm lint` exits 0 | Ran command directly — exit 1 ❌ |
| `pnpm build` exits 0 | Ran command directly — exit 0 ✅ |
| File existence (3 files) | `ls src/lib/types/` — all 3 present ✅ |
| No `any`/`unknown` on public fields | `grep -n "any\|unknown"` in source files — 0 matches ✅ |
| App still starts | `pnpm build` succeeds — treated as proxy for startup ✅ |

E2e tests are not warranted: F1 introduces no pages, routes, or user-facing flows. Playwright infrastructure is present but irrelevant here.

---

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| `pnpm typecheck` exits 0 | exit 0 | exit 0, 0 errors | ✅ |
| `pnpm lint` exits 0 | exit 0 | exit 1, 8 errors | ❌ |
| `pnpm build` exits 0 | exit 0 | exit 0, compiled OK | ✅ |
| `src/lib/types/domain.ts` exists | file present | present | ✅ |
| `domain.ts` exports `Event`, `IdentityMapping`, `UserProfile` | all 3 exported | all 3 exported + `PropertyValue` bonus | ✅ |
| `src/lib/types/api.ts` exists | file present | present | ✅ |
| `api.ts` exports all 22 required types | 22 types | 22 types — all confirmed by typecheck test | ✅ |
| `src/lib/types/index.ts` exists | file present | present | ✅ |
| `index.ts` re-exports from `domain` and `api` | all re-exported | all 26 types re-exported, barrel test passes | ✅ |
| No `any`/no `unknown` on public fields | 0 occurrences | 0 occurrences; `tsconfig.json` has `"strict": true` | ✅ |
| Type shapes match spec exactly | all field types correct | verified — `satisfies` assertions compile, including nullability checks | ✅ |

---

## Lint failure root cause

`pnpm lint` invokes `biome check` which scans every file matched by `"includes": ["**"]` in `biome.json`. The 8 errors break down as:

| File | Error type | Created by this sprint? |
|------|-----------|------------------------|
| `.claude/settings.local.json` | Formatter: wrong indentation | No — pre-existing |
| `features/feature_list.json` | Formatter: wrong indentation | No — pre-existing |
| `tests/unit/f1-api-types.ts` | `assist/source/organizeImports` — import order | No — pre-written by test-writer |
| `tests/unit/f1-barrel-exports.ts` | `assist/source/organizeImports` — import order | No — pre-written by test-writer |
| `tests/unit/f1-domain-types.ts` | `assist/source/organizeImports` — import order | No — pre-written by test-writer |

Running `biome check src/lib/types/` in isolation exits 0 with "Checked 3 files in 24ms. No fixes applied." — the **generator's own source files are clean**.

The sprint contract says `pnpm lint exits 0`, and it does not. This is a hard criterion failure regardless of where the blame sits.

---

## Spec gap: shared constants not implemented

The Task 2 spec acceptance criteria include:

> - [ ] Shared constants are defined

The "What to Build" section lists:
- Default and maximum page sizes
- Default date range (30 days)
- Funnel step limits (min 2, max 5)
- Breakdown top-N limit (e.g., 10)
- Date range presets (7 days, 30 days, 90 days)

The F1-plan.md sprint contract **does not mention constants** and lists no constants file in "Files to create or modify". The plan agent dropped this from the sprint contract, and so the generator never implemented it. No `src/lib/constants.ts` (or equivalent) exists. This is a spec requirement that is not satisfied.

---

## Score: 8/10

**Implementation quality of what was planned is high** — all type shapes are correct, strictly typed, barrel works, typecheck and build both pass. The score is capped at 8 because:

- Lint fails (hard criterion)
- Shared constants are missing (spec AC not satisfied, plan omission)

## Verdict: NEEDS_WORK

Approval threshold requires linter to pass. It does not.

---

## Feedback for next sprint

**Fix 1 — Lint (critical):**
The test files have import ordering style violations. Run `pnpm biome check --write tests/unit/f1-api-types.ts tests/unit/f1-barrel-exports.ts tests/unit/f1-domain-types.ts` to auto-apply Biome's safe import-sorting fix. These are purely cosmetic changes — no assertions are affected.

For the config JSON files, add the following to `biome.json` under `"files"`:
```json
"ignore": [".claude/", "features/"]
```
This is the correct fix — `.claude/` is a tooling config dir, `features/` holds planning docs, neither should be linted.

**Fix 2 — Shared constants (important):**
Create `src/lib/constants.ts` exporting:
```ts
export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 500;
export const DEFAULT_DATE_RANGE_DAYS = 30;
export const FUNNEL_MIN_STEPS = 2;
export const FUNNEL_MAX_STEPS = 5;
export const BREAKDOWN_TOP_N = 10;
export const DATE_RANGE_PRESETS = [7, 30, 90] as const;
```
Re-export from `src/lib/constants.ts` (not from the types barrel — these are values, not types). Add corresponding compile-time tests in `tests/unit/f1-constants.ts`.

## Notes

- The F1-plan.md sprint contract is a subset of the Task 2 spec acceptance criteria — it omits "Shared constants are defined". Future plan agents should map all spec AC items to sprint contract items.
- The `biome.json` `organizeImports` assistant rule runs on pre-written test files, causing lint failures that the generator cannot fix without violating the "do not modify test files" constraint. The correct fix is adding a biome ignore rule upfront for non-source directories, which should be part of the plan for any sprint that touches the test directory.
