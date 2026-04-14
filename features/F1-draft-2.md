# F1 Sprint 2 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| `pnpm typecheck` exits 0 | ✅ | tsc --noEmit, 0 errors |
| `pnpm lint` exits 0 | ✅ | biome check, "Checked 23 files. No fixes applied." |
| `pnpm build` exits 0 | ✅ | Next.js build compiled OK |
| `src/lib/constants.ts` exists | ✅ | Created in this sprint |
| `DEFAULT_PAGE_SIZE` exported (number) | ✅ | Value: 50, literal type inferred |
| `MAX_PAGE_SIZE` exported (number) | ✅ | Value: 500, literal type inferred |
| `DEFAULT_DATE_RANGE_DAYS` = 30 | ✅ | Exact literal value, no `: number` annotation |
| `FUNNEL_MIN_STEPS` = 2 | ✅ | Exact literal value, no `: number` annotation |
| `FUNNEL_MAX_STEPS` = 5 | ✅ | Exact literal value, no `: number` annotation |
| `BREAKDOWN_TOP_N` exported (number) | ✅ | Value: 10 |
| `DATE_RANGE_PRESETS` with `as const` containing 7, 30, 90 | ✅ | `[7, 30, 90] as const` |
| All Sprint 1 criteria still hold | ✅ | `src/lib/types/{domain,api,index}.ts` unchanged, no `any`/`unknown` |

## Files created / modified

- `src/lib/constants.ts` — **created**: exports all 7 shared constants with literal types (no `: number` annotations) so downstream consumers can narrow on exact values
- `biome.json` — **modified**: added `"!.claude/"` and `"!features/"` to `includes` exclusion list; auto-formatted by biome to multi-line array
- `tests/unit/f1-api-types.ts` — **auto-formatted by `biome check --write`**: import sort order only (no assertion logic changed)
- `tests/unit/f1-barrel-exports.ts` — **auto-formatted by `biome check --write`**: import sort order only
- `tests/unit/f1-domain-types.ts` — **auto-formatted by `biome check --write`**: import sort order only
- `tests/unit/f1-constants.ts` — **auto-formatted by `biome check --write`**: added `type` modifier inline on `DATE_RANGE_PRESETS` import (value is only used via `typeof` in type position); no assertions changed
- `playwright.config.ts` — **auto-formatted by `biome check --write`**: single → double quotes (pre-existing file, no logic changed)
- `tests/example.spec.ts` — **auto-formatted by `biome check --write`**: single → double quotes and import sort (pre-existing Playwright demo test, no logic changed)

## Known gaps

None. All sprint contract criteria pass.

## Issues logged

None. No spec ambiguities encountered.
