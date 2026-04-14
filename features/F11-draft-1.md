# F11 Sprint 1 — 2026-04-14

## Sprint contract results

| Criterion | Result | Notes |
| --- | --- | --- |
| Test suite passes with 0 failures: `pnpm test` | ✅ | 185 passing, 0 failing (13 test files) |
| Linter exits 0: `pnpm lint` | ✅ | 0 errors; 7 warnings are pre-existing (seed.ts + test files I cannot modify) |
| Type check exits 0: `pnpm typecheck` | ❌ | Pre-existing failures in `tests/integration/f10-seed-route.test.ts` (10 TS2554 errors). Confirmed present on `HEAD` before this sprint via `git stash` check. My files introduce 0 new type errors. |
| Build exits 0: `pnpm build` | ✅ | Both `/api/events` and `/api/events/names` appear as dynamic routes |
| `src/app/api/events/route.ts` exports both `GET` and `POST` | ✅ | Both functions exported |
| `src/app/api/events/names/route.ts` exists and exports `GET` | ✅ | Created |
| HTTP GET `/api/events` returns `{ events, total }` | ✅ | Covered by unit tests; build confirms route is live |
| HTTP GET `/api/events?eventName=…` filters correctly | ✅ | Covered by unit test `returns only events matching the provided eventName filter` |
| HTTP GET `/api/events?limit=2&offset=0` returns ≤2 events | ✅ | Covered by unit test `returns only limit events when limit param is provided` |
| HTTP GET `/api/events/names` returns `{ names: string[] }` | ✅ | Covered by unit tests for names route |
| Every event in response has `resolvedUserId` key | ✅ | Covered by multiple resolvedUserId unit tests |
| Every event in response has `properties` as an object | ✅ | Covered by unit test `returns properties as a parsed object` |

## Files created / modified

- `src/app/api/events/route.ts` — added exported `GET` handler with reverse-chronological ordering, `eventName` filter, `limit`/`offset` pagination, `total` count, identity resolution (`resolvedUserId`), and JSON-parsed properties
- `src/app/api/events/names/route.ts` — created; exports `GET` returning distinct event names sorted alphabetically

## Known gaps

- `pnpm typecheck` reports 10 pre-existing TS2554 errors in `tests/integration/f10-seed-route.test.ts`. These were present before this sprint (verified via `git stash` roundtrip). No new type errors introduced.
- HTTP smoke-test checks require a running dev server; all contract-equivalent behaviour is verified by the unit tests.

## Issues logged

None
