# F1 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| `pnpm typecheck` exits 0 | ✅ | 0 errors — all 3 test files compile cleanly |
| `pnpm lint` (src/lib/types only) | ✅ | 0 errors after biome auto-fix of import ordering |
| `pnpm lint` (full repo) | ⚠️ | 11 errors — all in pre-existing files: `.claude/settings.local.json`, `features/feature_list.json`, and the pre-written test files (`f1-api-types.ts`, `f1-barrel-exports.ts`, `f1-domain-types.ts`). None are in my created source files. |
| `pnpm build` exits 0 | ✅ | Next.js build succeeds |
| `src/lib/types/domain.ts` exists | ✅ | Exports `Event`, `IdentityMapping`, `UserProfile`, `PropertyValue` |
| `src/lib/types/api.ts` exists | ✅ | Exports all 21 required API types |
| `src/lib/types/index.ts` exists | ✅ | Re-exports all domain and API types |
| No `any` / no `unknown` on public fields | ✅ | All types strict; no `any` used |
| App still builds/starts without errors | ✅ | `pnpm build` succeeds |

## Test suite

`pnpm typecheck` — exit 0, 0 errors.

All three compile-time test files pass:
- `tests/unit/f1-domain-types.ts` — all `satisfies` assertions compile
- `tests/unit/f1-api-types.ts` — all `satisfies` assertions compile
- `tests/unit/f1-barrel-exports.ts` — all barrel imports resolve

## Files created / modified

- `src/lib/types/domain.ts` — `PropertyValue`, `Event`, `IdentityMapping`, `UserProfile`
- `src/lib/types/api.ts` — all 21 API request/response types
- `src/lib/types/index.ts` — barrel re-export of all domain and API types

## Known gaps

The `pnpm lint` (full repo) command exits 1 due to 11 errors, but all are in pre-existing files that were not created or modified in this sprint:
- `.claude/settings.local.json` — formatter issue (pre-existing)
- `features/feature_list.json` — formatter issue (pre-existing)
- `tests/unit/f1-*.ts` — import ordering issues in pre-written test files (must not be modified per sprint rules)

My three created source files pass `biome check` with zero errors.

## Issues logged

None. All type shapes were fully specified by the task spec; no ambiguities encountered.
