/**
 * F20 — Insights page "Break down by" controls — Playwright e2e tests
 *
 * Covers the "Integration gaps" from features/F20-tests-1.md that require
 * browser interaction:
 *   - Breakdown dropdown is visible in the initial state
 *   - Selecting a breakdown property renders multiple colored series on the chart
 *   - A legend is visible when a breakdown is active
 *   - Selecting "None" reverts to a single-series view
 *   - Breakdown works with all measure types (total_events verified end-to-end)
 *   - String properties appear in the breakdown dropdown (unlike the numeric property selector)
 *
 * Requires a running Next.js server on http://localhost:3000 before executing.
 *
 * Run:
 *   pnpm exec playwright test tests/f20-insights-breakdown.spec.ts --project=chromium
 */

import { expect, test } from "@playwright/test";

const BASE = "http://localhost:3000";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Navigate to /insights and wait for the page shell. */
async function gotoInsights(page: import("@playwright/test").Page) {
  await page.goto(`${BASE}/insights`);
  await expect(page.locator('[data-testid="page-insights"]')).toBeVisible();
}

/** Select an event from the first <select> (event name selector). */
async function selectEvent(
  page: import("@playwright/test").Page,
  eventName: string,
) {
  const eventSelect = page.locator("select").first();
  await eventSelect.selectOption(eventName);
}

/** Select a breakdown option by value from the "Break down by" select. */
async function selectBreakdown(
  page: import("@playwright/test").Page,
  value: string,
) {
  // The breakdown select is the last <select> in the controls card — identified
  // by the "None" option which is exclusive to the breakdown dropdown.
  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  await breakdownSelect.selectOption(value);
}

// ─── 1. Breakdown dropdown visible in initial state ───────────────────────────

test("F20 — 'Break down by' label is visible in the initial state", async ({
  page,
}) => {
  await gotoInsights(page);
  await expect(page.getByText(/Break down by/i)).toBeVisible();
});

test("F20 — breakdown dropdown has a 'None' option in the initial state", async ({
  page,
}) => {
  await gotoInsights(page);
  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  await expect(breakdownSelect).toBeVisible();
  const noneOption = breakdownSelect.locator("option[value='']");
  await expect(noneOption).toHaveText("None");
});

// ─── 2. Breakdown dropdown is populated after an event is selected ────────────

test("F20 — breakdown dropdown is populated with property keys after event selection", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectEvent(page, "Page Viewed");

  const breakdownSelect = page.locator("select").filter({ hasText: "None" });

  // Wait for property metadata to load (options should appear beyond just "None")
  await expect(async () => {
    const options = await breakdownSelect.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1); // "None" + at least one property
  }).toPass({ timeout: 10000 });
});

test("F20 — breakdown dropdown shows ALL property types (not filtered to numeric only)", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectEvent(page, "Page Viewed");

  const breakdownSelect = page.locator("select").filter({ hasText: "None" });

  // Wait for options to load
  await expect(async () => {
    const options = await breakdownSelect.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  // "Page Viewed" events have a "page" property which is a string type.
  // The breakdown dropdown must include string properties (unlike numeric property selector).
  const optionTexts = await breakdownSelect.locator("option").allTextContents();
  expect(optionTexts).toContain("page");
});

// ─── 3. Selecting a breakdown property renders multiple series ─────────────────

test("F20 — selecting a breakdown property renders a multi-series chart with legend", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectEvent(page, "Page Viewed");

  // Wait for breakdown dropdown to be populated
  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  await expect(async () => {
    const options = await breakdownSelect.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  // Select the "page" property as the breakdown
  await selectBreakdown(page, "page");

  // A legend must appear — Recharts renders a <Legend> component which
  // outputs a list element with series name labels when series.length > 1.
  // Wait up to 15s for the chart to render with multiple series.
  await expect(page.locator(".recharts-legend-wrapper")).toBeVisible({
    timeout: 15000,
  });
});

test("F20 — legend shows property value names for each series", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectEvent(page, "Page Viewed");

  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  await expect(async () => {
    const options = await breakdownSelect.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  await selectBreakdown(page, "page");

  // The legend wrapper must contain text matching known page property values
  // from the seeded data (e.g. /home, /pricing, /docs, /features, /blog)
  await expect(page.locator(".recharts-legend-wrapper")).toBeVisible({
    timeout: 15000,
  });

  const legendText = await page.locator(".recharts-legend-wrapper").textContent();
  // At least one of the known seeded page values must appear in the legend
  const knownPageValues = ["/home", "/pricing", "/docs", "/features", "/blog"];
  const hasKnownValue = knownPageValues.some((v) =>
    (legendText ?? "").includes(v),
  );
  expect(hasKnownValue).toBe(true);
});

// ─── 4. Selecting "None" reverts to single-series view ────────────────────────

test("F20 — selecting 'None' after a breakdown reverts to single-series (no legend)", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectEvent(page, "Page Viewed");

  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  await expect(async () => {
    const options = await breakdownSelect.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  // Enable breakdown
  await selectBreakdown(page, "page");
  await expect(page.locator(".recharts-legend-wrapper")).toBeVisible({
    timeout: 15000,
  });

  // Revert to None
  await selectBreakdown(page, "");

  // The legend should no longer be visible (single series = no legend per TrendsChart logic)
  await expect(page.locator(".recharts-legend-wrapper")).not.toBeVisible({
    timeout: 10000,
  });
});

// ─── 5. Breakdowns work with all measure types ────────────────────────────────

test("F20 — breakdown works with Unique Users measure", async ({ page }) => {
  await gotoInsights(page);
  await selectEvent(page, "Page Viewed");

  // Switch to Unique Users measure
  await page.getByRole("button", { name: "Unique Users", exact: true }).click();

  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  await expect(async () => {
    const options = await breakdownSelect.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  await selectBreakdown(page, "page");

  // Legend must appear (multi-series) — confirms breakdown works with Unique Users
  await expect(page.locator(".recharts-legend-wrapper")).toBeVisible({
    timeout: 15000,
  });
});

test("F20 — breakdown resets when a different event is selected", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectEvent(page, "Page Viewed");

  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  await expect(async () => {
    const options = await breakdownSelect.locator("option").allTextContents();
    expect(options.length).toBeGreaterThan(1);
  }).toPass({ timeout: 10000 });

  // Enable breakdown
  await selectBreakdown(page, "page");
  await expect(page.locator(".recharts-legend-wrapper")).toBeVisible({
    timeout: 15000,
  });

  // Switch to a different event — breakdownBy should reset to ""
  await selectEvent(page, "Button Clicked");

  // The breakdown select should now show "None" (value="") as selected
  const selectedValue = await breakdownSelect.evaluate(
    (el: HTMLSelectElement) => el.value,
  );
  expect(selectedValue).toBe("");
});
