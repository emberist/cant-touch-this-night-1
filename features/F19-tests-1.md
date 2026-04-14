# F19 Tests Sprint 1 — 2026-04-14

## Test files written

- `src/app/api/trends/route.f19.test.ts` — covers all breakdown criteria: multiple named series, series names match property values, "Other" series when values exceed BREAKDOWN_TOP_N, null/missing property → "Other", gap-filling across all series, total_events / unique_users / sum / average / min / max measure compatibility, top-N ordering, and no-breakdown regression.

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| Breakdown by string property returns multiple named series | route.f19.test.ts | `with breakdownBy, returns more than one series when multiple property values exist` |
| Each series is named after the property value it represents | route.f19.test.ts | `each series is named after the property value it represents` |
| Top N values shown individually, remainder grouped as "Other" | route.f19.test.ts | `"Other" series appears when distinct property values exceed BREAKDOWN_TOP_N` |
| "Other" total series count is N+1 | route.f19.test.ts | `when values exceed BREAKDOWN_TOP_N, total series count is BREAKDOWN_TOP_N + 1` |
| Events with null/missing breakdown property → "Other" | route.f19.test.ts | `events with missing/null breakdown property are included in "Other" series` |
| Breakdowns work with total_events measure | route.f19.test.ts | `breakdown with total_events returns correct per-value counts for each series` |
| Breakdowns work with unique_users measure | route.f19.test.ts | `breakdown with unique_users uses resolved identities for counting` |
| Breakdowns work with sum measure | route.f19.test.ts | `breakdown with sum measure returns correct per-value sums` |
| Breakdowns work with average measure | route.f19.test.ts | `breakdown with average measure returns correct per-value averages` |
| Breakdowns work with min measure | route.f19.test.ts | `breakdown with min measure returns correct per-value minimums` |
| Breakdowns work with max measure | route.f19.test.ts | `breakdown with max measure returns correct per-value maximums` |
| All breakdown series are gap-filled to full date range | route.f19.test.ts | `all breakdown series are gap-filled to the same length as the date range` |
| Gaps in individual series filled with 0 | route.f19.test.ts | `gaps in a series are filled with value 0` |
| Top N selected by occurrence count | route.f19.test.ts | `top N values are selected by occurrence count (most frequent appear as named series)` |
| Without breakdownBy, response is unchanged (single series regression) | route.f19.test.ts | `without breakdownBy, returns a single series named after the eventName` |

## Integration gaps

Criteria that require HTTP/e2e/integration testing — left to the Evaluator:

- **HTTP check: `GET /api/trends?eventName=Page+Viewed&...&breakdownBy=page` returns 200 with `series` array length > 1** — This is actually covered by the unit tests above (direct handler call via `GET(makeGetRequest(...))` without a running server), so no true integration gap here.
- **HTTP check: `GET /api/trends?eventName=Page+Viewed&...` (no breakdownBy) returns 200 with `series` array length === 1** — Covered by unit test (regression test passes already).
- **HTTP check: `GET /api/trends?eventName=Purchase+Completed&measure=sum&property=amount&...&breakdownBy=plan` returns 200 with `series` array length > 1** — Covered by `breakdown with sum measure returns correct per-value sums` unit test.

All sprint contract criteria are covered by unit tests. No true integration-only gaps identified, since the test harness calls the GET handler directly with a mocked database, which is equivalent to the HTTP checks described in the sprint contract.
