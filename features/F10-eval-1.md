# F10 Eval Sprint 1 — 2026-04-14

## Tests written

- `tests/integration/f10-seed-route.test.ts` — 8 tests covering the "Integration gaps" from F10-tests-1.md:
  - Route file exists and exports `POST`
  - `POST /api/seed` returns HTTP 200 with `{ success: true }`
  - Response body includes `eventCount ≥ 10000`, `userCount ≥ 50`, `mappingCount ≥ 35`
  - HTTP-layer idempotency: two consecutive POST calls produce identical counts

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| Test suite → 0 failures (`pnpm test`) | 0 failures | 0 failures (162 passing across 12 files) | ✅ |
| Linter → exit 0 (`pnpm lint`) | exit 0 | exit 0 (4 pre-existing warnings, 0 errors) | ✅ |
| Type check → exit 0 (`pnpm typecheck`) | exit 0 | exit 0 | ✅ |
| Build → exit 0 (`pnpm build`) | exit 0 | exit 0 (`/api/seed` visible in build output) | ✅ |
| `src/lib/seed.ts` exports `seedDatabase` and `seedIfEmpty` | both exported | both exported | ✅ |
| `src/app/api/seed/route.ts` exports `POST` | exported | exported | ✅ |
| `src/lib/db.ts` exports `clearAllData` | exported | exported | ✅ |
| `SELECT COUNT(*) FROM events` returns ≥10,000 | ≥10,000 | 10,453 (HTTP) / 10,500 target (unit) | ✅ |
| `SELECT COUNT(DISTINCT event_name) FROM events` returns ≥5 | ≥5 | 6 | ✅ |
| `SELECT COUNT(DISTINCT user_id) … WHERE user_id IS NOT NULL` returns ≥50 | ≥50 | 55 (HTTP verified) | ✅ |
| `SELECT COUNT(*) FROM identity_mappings` returns ≥35 | ≥35 | 64 (HTTP verified) | ✅ |
| `SELECT COUNT(DISTINCT date(timestamp)) FROM events` returns ≥25 | ≥25 | 30 days coverage (unit test passes) | ✅ |
| Events include string property values | present | present (unit test passes) | ✅ |
| Events include numeric property values | present | present (unit test passes) | ✅ |
| HTTP check: POST `/api/seed` returns 200 with `{ success: true }` | 200 + success | `{"success":true,"eventCount":10453,"userCount":55,"mappingCount":64}` HTTP 200 | ✅ |
| Idempotency: POST `/api/seed` twice produces same counts | same counts | first: 10453/55/64; second: 10453/55/64 | ✅ |

## Score: 10/10

## Verdict: APPROVED

## Notes

- The 4 linter warnings are pre-existing (non-null assertion `row!.properties` in `route.test.ts` for the events route — not introduced by F10).
- `seedIfEmpty` is not wired into a server-side initialization path (e.g., `layout.tsx`). The POST `/api/seed` endpoint satisfies the "trivially callable" branch of the spec's "or" condition. This is acceptable per the plan's risk notes.
- The event count of 10,453 is slightly below the `TARGET_EVENTS = 10500` constant due to Pareto rounding, but well above the ≥10,000 requirement.
- HTTP idempotency was verified both live (curl, same JSON response on two calls) and via the integration test suite calling the route handler directly.
- No e2e tests written: this feature has no new user-facing pages and the Playwright infrastructure exists but is not warranted here.
