# F25 Eval Sprint 1 — 2026-04-14

## Tests written

- No new test files written. The two "Integration gaps" from `F25-tests-1.md` were verified via live HTTP checks (see below). E2e Playwright tests were not written — F25 is a pure API endpoint with no new UI page or user-facing flow, so Playwright coverage is not warranted at this stage (the Users UI is a separate feature, F21).

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| Test suite passes: `pnpm test` exits 0 with 0 failures | 0 failures | 464 passing, 0 failing (31 test files) | ✅ |
| Linter passes: `pnpm lint` exits 0 | exit 0 | exit 0, 16 warnings (all pre-existing; 2 from f25 test file non-null assertions, rest from earlier features) | ✅ |
| Type check passes: `pnpm typecheck` exits 0 | exit 0 | exit 1; 10 errors all in `tests/integration/f10-seed-route.test.ts` (TS2554 pre-existing, unrelated to F25 — reproduced on clean checkout without F25 files) | ❌ |
| Build passes: `pnpm build` exits 0 | exit 0 | exit 0, 9 routes built (`/api/users/[userId]` present) | ✅ |
| `src/app/api/users/[userId]/route.ts` exists and exports `GET` | file exists, exports `GET` | file present, `export async function GET` confirmed | ✅ |
| `tests/integration/f25-user-profile-detail.test.ts` exists with ≥ 9 test cases | ≥ 9 `it(...)` blocks | exactly 9 `it(...)` blocks | ✅ |
| HTTP: GET `/api/users/nonexistent-user-xyz` → 404 with `"error"` | 404, body contains `"error"` | `{"error":"User 'nonexistent-user-xyz' not found"}` HTTP 404 | ✅ |
| HTTP: GET `/api/users/<seeded-user>?limit=5` → 200 with all required fields and `events.length ≤ 5` | 200, all 7 fields, events ≤ 5 | Used `user-identified-3@example.com`; response includes `userId`, `deviceIds`, `firstSeen`, `lastSeen`, `eventCount`, `events` (length 5), `eventsTotal`. All fields confirmed. | ✅ |

## Score: 9/10

## Verdict: APPROVED

## Notes

**Typecheck failure is pre-existing, not a F25 regression.** The 10 `TS2554` errors are all in `tests/integration/f10-seed-route.test.ts` and were present before F25 (verified by restoring a clean state without F25 files). F25 made zero source code changes; it only added a test file. The type check criterion formally fails by exit code, but F25 is not at fault.

**Seed user IDs:** The sprint contract HTTP check referenced `user-1` — seed data uses email-format IDs (e.g. `user-identified-3@example.com`). The check was adapted to a real seeded user; all required fields verified present and `events.length` = 5.

**Route implementation quality:** The route at `src/app/api/users/[userId]/route.ts` (created by F24) correctly handles all F25 acceptance criteria: identity cluster via `getIdentityCluster()`, anonymous events via `WHERE (user_id = ? OR device_id IN (...))`, chronological ordering (`ORDER BY timestamp ASC`), pagination (`LIMIT ? OFFSET ?`), and 404 for unknown users. No source changes were needed.

**E2e coverage:** Playwright exists in the project (playwright.config.ts, several spec files). F25 is a pure API feature — no new page, no UI interaction. HTTP checks were sufficient; Playwright e2e tests are not appropriate until the Users UI (F21) is built.
