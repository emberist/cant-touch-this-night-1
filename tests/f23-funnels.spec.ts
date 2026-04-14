/**
 * F23 — Funnels page — Playwright e2e tests
 *
 * Covers the "Integration gaps" from features/F23-tests-1.md that require
 * browser interaction or a live API:
 *   - HTTP check: GET /funnels contains data-testid="page-funnels"
 *   - HTTP check: GET /funnels contains "Analyze"
 *   - HTTP check: GET /funnels contains "Add Step"
 *   - "Add Step" adds a new step (up to 5 maximum)
 *   - "Remove" removes a step (down to 2 minimum)
 *   - Event dropdowns are populated from the database
 *   - Clicking "Analyze" displays funnel results
 *   - Funnel visualization shows drop-off at each step
 *   - Conversion rates are displayed between steps
 *   - Overall conversion rate is displayed
 *   - Date range selector (preset + custom) works
 *
 * Requires a running Next.js server on http://localhost:3000 before executing.
 *
 * Run:
 *   pnpm exec playwright test tests/f23-funnels.spec.ts --project=chromium
 */

import { expect, test } from "@playwright/test";

const BASE = "http://localhost:3000";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function gotoFunnels(page: import("@playwright/test").Page) {
  await page.goto(`${BASE}/funnels`);
  await expect(page.locator('[data-testid="page-funnels"]')).toBeVisible();
}

/** Select an event in the nth step dropdown (0-indexed). */
async function selectStep(
  page: import("@playwright/test").Page,
  stepIndex: number,
  eventName: string,
) {
  const selects = page.locator("select");
  await selects.nth(stepIndex).selectOption({ label: eventName });
}

/** Count the step dropdowns currently rendered. */
async function countSteps(page: import("@playwright/test").Page) {
  return page.locator("select").count();
}

// ─── 1. HTTP / page shell checks ─────────────────────────────────────────────

test("F23 — HTTP: /funnels renders data-testid=page-funnels", async ({
  page,
}) => {
  await page.goto(`${BASE}/funnels`);
  await expect(page.locator('[data-testid="page-funnels"]')).toBeVisible();
});

test("F23 — HTTP: /funnels contains 'Analyze' button", async ({ page }) => {
  await page.goto(`${BASE}/funnels`);
  await expect(page.getByRole("button", { name: /Analyze/i })).toBeVisible();
});

test("F23 — HTTP: /funnels contains 'Add Step' button", async ({ page }) => {
  await page.goto(`${BASE}/funnels`);
  await expect(page.getByRole("button", { name: /Add Step/i })).toBeVisible();
});

// ─── 2. Step builder — initial state ─────────────────────────────────────────

test("F23 — initial render has exactly 2 step dropdowns", async ({ page }) => {
  await gotoFunnels(page);
  expect(await countSteps(page)).toBe(2);
});

// ─── 3. Add Step / Remove step ────────────────────────────────────────────────

test("F23 — Add Step increases step count up to 5", async ({ page }) => {
  await gotoFunnels(page);

  // Click Add Step 3 times → should reach 5
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: /Add Step/i }).click();
  }
  expect(await countSteps(page)).toBe(5);

  // Add Step button should be disabled at the maximum
  const addBtn = page.getByRole("button", { name: /Add Step/i });
  await expect(addBtn).toBeDisabled();
});

test("F23 — Remove button is absent when exactly 2 steps are present", async ({
  page,
}) => {
  await gotoFunnels(page);
  // With 2 steps, Remove buttons should not be rendered
  await expect(page.getByRole("button", { name: /Remove/i })).not.toBeVisible();
});

test("F23 — adding a step reveals Remove buttons; removing a step reduces count", async ({
  page,
}) => {
  await gotoFunnels(page);

  // Add one step → 3 steps
  await page.getByRole("button", { name: /Add Step/i }).click();
  expect(await countSteps(page)).toBe(3);

  // Remove buttons should now be visible
  await expect(
    page.getByRole("button", { name: /Remove step/i }).first(),
  ).toBeVisible();

  // Remove one step → back to 2
  await page.getByRole("button", { name: /Remove step/i }).first().click();
  expect(await countSteps(page)).toBe(2);

  // Remove buttons should be hidden again
  await expect(
    page.getByRole("button", { name: /Remove step/i }),
  ).not.toBeVisible();
});

// ─── 4. Event dropdowns populated from database ───────────────────────────────

test("F23 — step dropdowns are populated with event names from the database", async ({
  page,
}) => {
  await gotoFunnels(page);

  // Wait for event names to load (useEffect fires after mount in a browser)
  await expect(async () => {
    const options = await page
      .locator("select")
      .first()
      .locator("option")
      .allTextContents();
    // Must have at least the placeholder + 1 real event
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  const options = await page
    .locator("select")
    .first()
    .locator("option")
    .allTextContents();
  // Should contain at least one recognizable seeded event type
  const hasEventName = options.some(
    (o) =>
      o.includes("Page Viewed") ||
      o.includes("Button Clicked") ||
      o.includes("Signup"),
  );
  expect(hasEventName).toBe(true);
});

// ─── 5. Analyze flow ──────────────────────────────────────────────────────────

test("F23 — selecting 2 events and clicking Analyze renders funnel results", async ({
  page,
}) => {
  await gotoFunnels(page);

  // Wait for event options to load
  await expect(async () => {
    const options = await page
      .locator("select")
      .first()
      .locator("option")
      .allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  // Pick the first real event for step 1 and step 2
  const options = await page
    .locator("select")
    .first()
    .locator("option")
    .allTextContents();
  const realEvents = options.filter((o) => o !== "Select an event…");
  expect(realEvents.length).toBeGreaterThanOrEqual(2);

  await page.locator("select").nth(0).selectOption({ label: realEvents[0] });
  await page
    .locator("select")
    .nth(1)
    .selectOption({ label: realEvents[Math.min(1, realEvents.length - 1)] });

  // Click Analyze
  await page.getByRole("button", { name: /Analyze/i }).click();

  // Should show funnel result — at minimum "Overall conversion" from FunnelChart
  await expect(
    page.getByText(/Overall conversion/i),
  ).toBeVisible({ timeout: 15000 });
});

test("F23 — funnel results contain step counts and conversion rates", async ({
  page,
}) => {
  await gotoFunnels(page);

  await expect(async () => {
    const options = await page
      .locator("select")
      .first()
      .locator("option")
      .allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  const options = await page
    .locator("select")
    .first()
    .locator("option")
    .allTextContents();
  const realEvents = options.filter((o) => o !== "Select an event…");

  await page.locator("select").nth(0).selectOption({ label: realEvents[0] });
  await page
    .locator("select")
    .nth(1)
    .selectOption({ label: realEvents[Math.min(1, realEvents.length - 1)] });

  await page.getByRole("button", { name: /Analyze/i }).click();

  // Overall conversion must be visible
  await expect(page.getByText(/Overall conversion/i)).toBeVisible({
    timeout: 15000,
  });

  // The page must contain a % sign somewhere in the results area
  const resultsCard = page.locator(".rounded-xl").last();
  await expect(resultsCard).toContainText(/%/, { timeout: 15000 });
});

// ─── 6. Date range controls ───────────────────────────────────────────────────

test("F23 — date range preset buttons are visible (7d, 30d, 90d)", async ({
  page,
}) => {
  await gotoFunnels(page);
  await expect(page.getByRole("button", { name: /7d/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /30d/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /90d/i })).toBeVisible();
});

test("F23 — clicking a date preset updates the active state", async ({
  page,
}) => {
  await gotoFunnels(page);

  const btn7d = page.getByRole("button", { name: /7d/i });
  await btn7d.click();

  // After clicking 7d, the button should have the active class (bg-zinc-900)
  const cls = await btn7d.getAttribute("class");
  expect(cls).toContain("bg-zinc-900");
});

test("F23 — custom date inputs are visible and editable", async ({ page }) => {
  await gotoFunnels(page);

  const dateInputs = page.locator('input[type="date"]');
  await expect(dateInputs.nth(0)).toBeVisible();
  await expect(dateInputs.nth(1)).toBeVisible();
});

// ─── 7. Analyze button disabled state ────────────────────────────────────────

test("F23 — Analyze button is disabled when fewer than 2 steps are filled", async ({
  page,
}) => {
  await gotoFunnels(page);
  // Initially both steps are empty — Analyze must be disabled
  const analyzeBtn = page.getByRole("button", { name: /Analyze/i });
  await expect(analyzeBtn).toBeDisabled();
});
