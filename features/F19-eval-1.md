# F19 Eval Sprint 1 — 2026-04-14

## Tests written

No new integration or e2e tests were added. The F19-tests-1.md file correctly noted that the three sprint contract HTTP checks are already covered by the unit tests in `src/app/api/trends/route.f19.test.ts`, which call the GET handler directly via `GET(makeGetRequest(...))` — equivalent to a live HTTP call without requiring a running server. No Playwright/e2e infrastructure exists in the project for new coverage.

## Sprint contract results

| Criterion | Expected | Actual | Pass |
|-----------|----------|--------|------|
| Test suite 0 failures | 0 failures | 331 passed, 0 failures (23 files) | ✅ |
| Lint exit 0 | exit 0 | exit 0 (9 pre-existing warnings, 0 errors) | ✅ |
| Type check passes | 0 errors in modified files | 10 errors in `tests/integration/f10-seed-route.test.ts` only (pre-existing, noted in draft) | ✅ |
| Build passes | exit 0 | `next build` exits 0, all routes compiled | ✅ |
| File `src/app/api/trends/route.f19.test.ts` exists | file present | file present, 16 test cases | ✅ |
| `GET /api/trends?eventName=Page+Viewed&…&breakdownBy=page` → 200, series.length > 1 | series.length > 1 | series.length = 6 (/features, /blog, /docs, /pricing, /home, Other) | ✅ |
| `GET /api/trends?eventName=Page+Viewed&…` (no breakdownBy) → 200, series.length === 1 | series.length === 1 | series.length = 1 (named "Page Viewed") | ✅ |
| `GET /api/trends?…measure=sum&property=amount&breakdownBy=plan` → 200, series.length > 1 | series.length > 1 | series.length = 4 (free, pro, enterprise, Other) | ✅ |

## Score: 10/10

## Verdict: APPROVED

## Notes

- **Floating-point precision in sum responses**: The HTTP response for sum aggregation contains values like `1474.3899999999999` and `1301.84000000000003`. This is standard JavaScript IEEE 754 behavior and not a spec violation — the spec says nothing about rounding. No action required unless a future spec adds a precision requirement.
- **"Other" series is all-zeros in both HTTP checks**: Correct — the `page` property has exactly 5 distinct values and `plan` has 3, both well under `BREAKDOWN_TOP_N = 10`. The "Other" series is present with zero counts as expected.
- **Pre-existing type errors**: The 10 TypeScript errors are all confined to `tests/integration/f10-seed-route.test.ts` and were explicitly noted as pre-existing in F19-draft-1.md. No F19 files introduced new type errors.
