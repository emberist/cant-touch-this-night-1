/**
 * F18 — Insights page numeric measure controls — Playwright e2e tests
 *
 * Covers the "Integration gaps" from features/F18-tests-1.md that require
 * browser interaction because they depend on state changes:
 *   - Property dropdown only shows numeric properties
 *   - Selecting a numeric measure reveals the property dropdown
 *   - Selecting a numeric measure + property causes a chart update
 *   - Switching back to Total Events / Unique Users hides the property dropdown
 *   - String properties do not appear in the numeric property dropdown
 *
 * Requires a running Next.js server on http://localhost:3000 before executing.
 *
 * Run:
 *   pnpm exec playwright test tests/f18-insights-numeric-measures.spec.ts --project=chromium
 */

import { expect, test } from "@playwright/test";

const BASE = "http://localhost:3000";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Navigate to /insights and wait for the page shell to appear. */
async function gotoInsights(page: import("@playwright/test").Page) {
  await page.goto(`${BASE}/insights`);
  await expect(page.locator('[data-testid="page-insights"]')).toBeVisible();
}

/** Click a measure toggle button by its visible label text. */
async function selectMeasure(
  page: import("@playwright/test").Page,
  label: string,
) {
  // Measure buttons live inside the controls card — match by exact label text
  await page.getByRole("button", { name: label, exact: true }).click();
}

// ─── 1. Property dropdown absent in initial state ─────────────────────────────

test("F18 — property dropdown is NOT visible in initial state (measure=total_events)", async ({
  page,
}) => {
  await gotoInsights(page);
  // The property <select> has placeholder "Select a property..." — must be absent
  await expect(page.getByText("Select a property...")).not.toBeVisible();
});

// ─── 2. Selecting a numeric measure reveals the property dropdown ─────────────

test("F18 — selecting Sum measure reveals the property dropdown", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectMeasure(page, "Sum");
  // After selecting a numeric measure the property selector must appear
  await expect(
    page.locator("select").filter({ hasText: "Select a property..." }),
  ).toBeVisible({ timeout: 5000 });
});

test("F18 — selecting Average measure reveals the property dropdown", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectMeasure(page, "Average");
  await expect(
    page.locator("select").filter({ hasText: "Select a property..." }),
  ).toBeVisible({ timeout: 5000 });
});

test("F18 — selecting Min measure reveals the property dropdown", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectMeasure(page, "Min");
  await expect(
    page.locator("select").filter({ hasText: "Select a property..." }),
  ).toBeVisible({ timeout: 5000 });
});

test("F18 — selecting Max measure reveals the property dropdown", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectMeasure(page, "Max");
  await expect(
    page.locator("select").filter({ hasText: "Select a property..." }),
  ).toBeVisible({ timeout: 5000 });
});

// ─── 3. Switching back to Total Events / Unique Users hides the dropdown ──────

test("F18 — switching back to Total Events hides the property dropdown", async ({
  page,
}) => {
  await gotoInsights(page);
  // Show it first
  await selectMeasure(page, "Sum");
  await expect(
    page.locator("select").filter({ hasText: "Select a property..." }),
  ).toBeVisible({ timeout: 5000 });
  // Now revert
  await selectMeasure(page, "Total Events");
  await expect(page.getByText("Select a property...")).not.toBeVisible();
});

test("F18 — switching back to Unique Users hides the property dropdown", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectMeasure(page, "Max");
  await expect(
    page.locator("select").filter({ hasText: "Select a property..." }),
  ).toBeVisible({ timeout: 5000 });
  await selectMeasure(page, "Unique Users");
  await expect(page.getByText("Select a property...")).not.toBeVisible();
});

// ─── 4. Property dropdown only shows numeric properties ───────────────────────

test("F18 — property dropdown only shows numeric properties for a seeded event", async ({
  page,
}) => {
  await gotoInsights(page);

  // Select an event that has both string and numeric properties.
  // "Purchase Completed" is seeded with numeric 'amount' and string 'plan'.
  const eventSelect = page.locator("select").first();
  await eventSelect.selectOption("Purchase Completed");

  // Switch to a numeric measure to show the property dropdown
  await selectMeasure(page, "Sum");

  // Wait for properties to load (useEffect fires after event selection)
  const propSelect = page
    .locator("select")
    .filter({ hasText: "Select a property..." });
  await expect(propSelect).toBeVisible({ timeout: 10000 });

  // Gather all option texts (excluding the placeholder)
  const optionTexts = await propSelect.locator("option").allTextContents();
  const nonPlaceholder = optionTexts.filter(
    (t) => t !== "Select a property...",
  );

  // There must be at least one numeric property available
  expect(nonPlaceholder.length).toBeGreaterThan(0);

  // 'amount' (numeric) must be present — it's seeded on Purchase Completed events
  expect(nonPlaceholder).toContain("amount");

  // String-typed properties (e.g. 'plan', 'page') must NOT appear
  // We check that known string properties from seed data are absent
  const knownStringProps = ["plan", "page", "button", "feature"];
  for (const strProp of knownStringProps) {
    if (nonPlaceholder.includes(strProp)) {
      throw new Error(
        `String property "${strProp}" should not appear in numeric property dropdown`,
      );
    }
  }
});

// ─── 5. Selecting event + numeric measure + property triggers a chart update ──

test("F18 — selecting an event, Sum measure, and a property renders chart data", async ({
  page,
}) => {
  await gotoInsights(page);

  // Select an event
  const eventSelect = page.locator("select").first();
  await eventSelect.selectOption("Purchase Completed");

  // Select Sum measure
  await selectMeasure(page, "Sum");

  // Wait for the property dropdown to load options
  const propSelect = page
    .locator("select")
    .filter({ hasText: "Select a property..." });
  await expect(propSelect).toBeVisible({ timeout: 10000 });

  // Get first real option and select it
  const options = await propSelect.locator("option").allTextContents();
  const firstNumericProp = options.find((t) => t !== "Select a property...");
  expect(firstNumericProp).toBeDefined();
  await propSelect.selectOption(firstNumericProp as string);

  // After selection, the page should render chart content (not the "no data" empty state)
  // Allow up to 15 seconds for the chart to render
  await expect(
    page.locator('[data-testid="page-insights"]').locator(".."),
  ).not.toContainText("Select an event", { timeout: 15000 });

  // The chart container should exist (no error banner, no empty-state "No data found")
  await expect(page.getByText("No data found for the selected parameters")).not.toBeVisible({
    timeout: 15000,
  });
});
