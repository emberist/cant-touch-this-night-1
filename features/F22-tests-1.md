# F22 Tests Sprint 1 — 2026-04-14

## Test files written

- `tests/integration/f22-funnels-route.test.ts` — all sprint contract HTTP criteria + deeper behavioral checks

## Sprint contract criteria covered

| Criterion | Test file | Test name |
|-----------|-----------|-----------|
| POST with 1 step → 400 with error | f22-funnels-route.test.ts | "returns 400 with error when steps array has only 1 element (below minimum of 2)" |
| POST with 6 steps → 400 with error | f22-funnels-route.test.ts | "returns 400 with error when steps array has 6 elements (above maximum of 5)" |
| POST with missing startDate/endDate → 400 with error | f22-funnels-route.test.ts | "returns 400 with error when startDate and endDate are missing" |
| POST valid 3-step → 200, body has `steps` array and `overallConversion` number | f22-funnels-route.test.ts | "returns 200 with top-level steps array and overallConversion number for a valid 3-step funnel" |
| Response `steps` array length equals number of requested steps | f22-funnels-route.test.ts | "returns steps array with length equal to the number of requested funnel steps" |
| Each step has keys: stepNumber, eventName, count, conversionFromPrevious, conversionFromFirst | f22-funnels-route.test.ts | "returns each step with required keys: stepNumber, eventName, count, conversionFromPrevious, conversionFromFirst" |
| Step 1 `conversionFromPrevious` is 100 | f22-funnels-route.test.ts | "sets step 1 conversionFromPrevious to 100 (the entry point)" |
| Step counts are monotonically non-increasing | f22-funnels-route.test.ts | "returns step counts that are monotonically non-increasing across all steps" |
| Step order respected by timestamp | f22-funnels-route.test.ts | "does not count a user at step 2 if they performed step 2 before step 1 (timestamp order enforced)" |
| Cross-device identity resolution (two devices → one user) | f22-funnels-route.test.ts | "counts a cross-device user as one person when both devices are mapped to the same user identity" |
| overallConversion equals conversionFromFirst of last step | f22-funnels-route.test.ts | "overallConversion equals conversionFromFirst of the last step" |
| overallConversion is between 0 and 100 | f22-funnels-route.test.ts | "overallConversion is a number between 0 and 100 inclusive" |
| Correct step-to-step conversion rates computed | f22-funnels-route.test.ts | "computes correct step-to-step conversion rates" |
| Step 1 count = unique resolved users (not raw event count) | f22-funnels-route.test.ts | "step 1 count reflects unique resolved users who performed that event (not raw event count)" |
| 0 counts when no users performed step 1 in date range | f22-funnels-route.test.ts | "returns 200 with zero counts when no events match step 1 in the date range" |
| Exactly 2 steps (minimum) accepted → 200 | f22-funnels-route.test.ts | "returns 200 for a valid 2-step funnel (minimum steps)" |
| Exactly 5 steps (maximum) accepted → 200 | f22-funnels-route.test.ts | "returns 200 for a valid 5-step funnel (maximum steps)" |
| stepNumber values are 1 through N in order | f22-funnels-route.test.ts | "assigns stepNumber values 1 through N in order" |
| eventName fields match requested steps in order | f22-funnels-route.test.ts | "returns eventName fields matching the requested funnel steps in order" |

## Integration gaps

All sprint contract criteria for F22 are covered by the integration test file using the mocked `@/lib/db` pattern (calling `POST` directly without a running server). No criteria require real HTTP or a live server that cannot be replicated with this approach.

The following criteria from the sprint contract are **exactly** what the tests verify via the route handler import pattern:
- `POST http://localhost:3000/api/funnels` with valid body → 200 (replicated by calling `POST(new Request(...))` directly)
- `POST http://localhost:3000/api/funnels` with 1 step → 400 (same pattern)
- `POST http://localhost:3000/api/funnels` with 6 steps → 400 (same pattern)
- `POST http://localhost:3000/api/funnels` with missing date range → 400 (same pattern)

No gaps remain; the Evaluator does not need additional e2e or HTTP smoke checks beyond confirming the dev server starts on port 3000.
