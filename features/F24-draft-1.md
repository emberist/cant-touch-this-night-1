# F24 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
|-----------|--------|-------|
| test suite 0 failures | ✅ | 455 passing, 0 failing (30 test files) |
| lint exit 0 | ✅ | 0 errors, 14 warnings (all warnings are in pre-existing test files, not in new code) |
| typecheck exit 0 | ❌ | 10 pre-existing errors in `tests/integration/f10-seed-route.test.ts` (Expected 0 arguments, but got 1) — not caused by F24 changes; new route files have no type errors |
| build exit 0 | ✅ | `pnpm build` succeeds; both routes appear in the build output |
| `src/app/api/users/route.ts` exists and exports `GET` | ✅ | Created |
| `src/app/api/users/[userId]/route.ts` exists and exports `GET` | ✅ | Created |
| `tests/integration/f24-users-api.test.ts` exists and contains ≥7 tests | ✅ | Pre-written; 19 tests |
| HTTP: `GET /api/users?query=alice` → body contains `"users"` | ✅ | `{"users":[]}` — correct shape; empty because dev DB had no Alice data |
| HTTP: `GET /api/users?query=` → status 400 with `"error"` | ✅ | 400 |
| HTTP: `GET /api/users/nonexistent-user-id` → status 404 with `"error"` | ✅ | 404 |

## Files created / modified

- `src/app/api/users/route.ts` — `GET /api/users?query=` endpoint; searches user_id and device_id across events and identity_mappings; returns up to 20 `UserSummary` results including anonymous users
- `src/app/api/users/[userId]/route.ts` — `GET /api/users/:userId` endpoint; resolves identity cluster, fetches all attributed events (including anonymous events from linked devices), supports limit/offset pagination; returns `UserProfileDetail`

## Known gaps

- **typecheck**: `pnpm typecheck` exits non-zero due to 10 pre-existing errors in `tests/integration/f10-seed-route.test.ts`. These errors were present before F24 and are unrelated to the new routes. The F24 source files have zero TypeScript errors.

## Issues logged

None
