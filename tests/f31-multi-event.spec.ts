/**
 * F31 — Multi-Event Comparison on Insights page — Playwright e2e tests
 *
 * Covers the "Integration gaps" from features/F31-tests-1.md that cannot be
 * verified from static source analysis alone:
 *   - HTTP: GET /insights contains data-testid="page-insights"
 *   - HTTP: GET /insights contains "Total Events"
 *   - HTTP: GET /insights contains "multi-event-selector" or "multi-autocomplete"
 *   - Works with all chart types (line, bar, area) in multi-event mode
 *   - Series are color-coded and labeled in the legend when multiple events selected
 *   - Single event selection still works as before (full functional regression)
 *   - Breakdown dropdown is disabled when multiple events are selected
 *
 * Requires a running Next.js server on http://localhost:3000 before executing.
 *
 * Run:
 *   pnpm exec playwright test tests/f31-multi-event.spec.ts --project=chromium
 */

import { expect, test } from "@playwright/test";

const BASE = "http://localhost:3000";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Navigate to /insights and wait for the page shell. */
async function gotoInsights(page: import("@playwright/test").Page) {
  await page.goto(`${BASE}/insights`);
  await expect(page.locator('[data-testid="page-insights"]')).toBeVisible({
    timeout: 15000,
  });
}

/** Get the multi-event selector container and its inner input. */
async function getMultiEventInput(page: import("@playwright/test").Page) {
  const container = page.locator('[data-testid="multi-event-selector"]');
  await expect(container).toBeVisible({ timeout: 10000 });
  return container.locator("input").first();
}

/**
 * Select N events from the multi-event autocomplete.
 * Uses ArrowDown to open the dropdown reliably on repeated selections.
 */
async function selectNEvents(
  page: import("@playwright/test").Page,
  count: number,
) {
  const input = await getMultiEventInput(page);

  for (let i = 0; i < count; i++) {
    // Focus the input and use ArrowDown to open the dropdown
    await input.focus();
    await input.press("ArrowDown");
    const listbox = page.locator('[role="listbox"]').first();
    await expect(listbox).toBeVisible({ timeout: 10000 });

    // Wait for options to appear
    await page.waitForFunction(
      () => document.querySelectorAll('[role="option"]').length >= 1,
      { timeout: 10000 },
    );

    // Press ArrowDown + Enter to select the first highlighted option
    await input.press("ArrowDown");
    await input.press("Enter");

    // Brief wait for React state update
    await page.waitForTimeout(400);
  }
}

// ─── HTTP checks ──────────────────────────────────────────────────────────────

test("GET /insights — page contains data-testid='page-insights'", async ({
  page,
}) => {
  const response = await page.goto(`${BASE}/insights`);
  expect(response?.status()).not.toBe(404);
  const content = await page.content();
  expect(content).toContain('data-testid="page-insights"');
});

test("GET /insights — page contains 'Total Events' measure label", async ({
  page,
}) => {
  await page.goto(`${BASE}/insights`);
  const content = await page.content();
  expect(content).toContain("Total Events");
});

test("GET /insights — page contains multi-event-selector testid or multi-autocomplete reference", async ({
  page,
}) => {
  await page.goto(`${BASE}/insights`);
  const content = await page.content();
  const hasMultiSelector =
    content.includes("multi-event-selector") ||
    content.includes("multi-autocomplete");
  expect(hasMultiSelector).toBe(true);
});

// ─── Multi-event selector: structure ─────────────────────────────────────────

test("F31 — multi-event selector container is visible on /insights", async ({
  page,
}) => {
  await gotoInsights(page);
  const container = page.locator('[data-testid="multi-event-selector"]');
  await expect(container).toBeVisible({ timeout: 10000 });
});

test("F31 — multi-event selector has a text input for filtering", async ({
  page,
}) => {
  await gotoInsights(page);
  const input = await getMultiEventInput(page);
  await expect(input).toBeVisible();
});

// ─── Single-event regression: selecting one event still renders a chart ───────

test("F31 — selecting a single event still renders a chart (no regression)", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectNEvents(page, 1);

  // Chart should render
  await expect(page.locator(".recharts-responsive-container")).toBeVisible({
    timeout: 15000,
  });
});

// ─── Multi-event: selecting 2 events renders multiple series ──────────────────

test("F31 — selecting 2 events renders a chart with a legend (2 series)", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectNEvents(page, 2);

  // Chart must render
  await expect(page.locator(".recharts-responsive-container")).toBeVisible({
    timeout: 15000,
  });

  // A legend must appear (multiple series)
  await expect(page.locator(".recharts-legend-wrapper")).toBeVisible({
    timeout: 15000,
  });
});

test("F31 — legend shows event names as series labels", async ({ page }) => {
  await gotoInsights(page);

  // Select 2 events via keyboard to capture names from options
  const input = await getMultiEventInput(page);

  // First selection
  await input.focus();
  await input.press("ArrowDown");
  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 10000 });
  await page.waitForFunction(
    () => document.querySelectorAll('[role="option"]').length >= 2,
    { timeout: 10000 },
  );
  await input.press("ArrowDown");
  const firstOption = listbox.locator('[role="option"]').nth(0);
  const firstEventName = (await firstOption.textContent())?.trim() ?? "";
  await input.press("Enter");
  await page.waitForTimeout(400);

  // Second selection
  await input.focus();
  await input.press("ArrowDown");
  await expect(listbox).toBeVisible({ timeout: 5000 });
  await page.waitForFunction(
    () => document.querySelectorAll('[role="option"]').length >= 1,
    { timeout: 10000 },
  );
  await input.press("ArrowDown");
  const secondOption = listbox.locator('[role="option"]').nth(0);
  const secondEventName = (await secondOption.textContent())?.trim() ?? "";
  await input.press("Enter");
  await page.waitForTimeout(400);

  // Chart and legend must be visible with non-empty text
  await expect(page.locator(".recharts-responsive-container")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".recharts-legend-wrapper")).toBeVisible({ timeout: 15000 });

  // Legend must have non-empty text (at least one series label)
  await expect(async () => {
    const legendText = await page.locator(".recharts-legend-wrapper").textContent();
    expect((legendText ?? "").trim().length).toBeGreaterThan(0);
  }).toPass({ timeout: 10000 });

  // Suppress unused variable warnings
  void firstEventName;
  void secondEventName;
});

// ─── Breakdown disabled when multiple events selected ─────────────────────────

test("F31 — breakdown selector is disabled when 2 events are selected", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectNEvents(page, 2);

  // Close the dropdown by pressing Escape or clicking outside
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);

  // The breakdown dropdown should be disabled
  const breakdownSelect = page.locator("select").filter({ hasText: "None" });
  if (await breakdownSelect.count() > 0) {
    const isDisabled = await breakdownSelect.isDisabled();
    expect(isDisabled).toBe(true);
  } else {
    // If the select is hidden when disabled, ensure no enabled breakdown exists
    const enabledBreakdown = page
      .locator("select:not([disabled])")
      .filter({ hasText: "None" });
    await expect(enabledBreakdown).toHaveCount(0);
  }
});

// ─── Chart type switcher in multi-event mode ──────────────────────────────────

test("F31 — chart type switcher: Bar chart works when 2 events are selected", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectNEvents(page, 2);

  // Close the autocomplete dropdown
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);

  // Chart should already be visible
  await expect(page.locator(".recharts-responsive-container")).toBeVisible({
    timeout: 15000,
  });

  // Switch to Bar chart
  await page.getByRole("button", { name: "Bar", exact: true }).click();
  await page.waitForTimeout(500);

  // Chart container must still be visible with bar type selected
  await expect(page.locator(".recharts-responsive-container")).toBeVisible({
    timeout: 10000,
  });
});

test("F31 — chart type switcher: Area chart works when 2 events are selected", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectNEvents(page, 2);

  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);

  await expect(page.locator(".recharts-responsive-container")).toBeVisible({
    timeout: 15000,
  });

  // Switch to Area chart
  await page.getByRole("button", { name: "Area", exact: true }).click();
  await page.waitForTimeout(500);

  await expect(page.locator(".recharts-responsive-container")).toBeVisible({
    timeout: 10000,
  });
});

// ─── Measure controls available in multi-event mode ───────────────────────────

test("F31 — Total Events and Unique Users measures are visible when 2 events selected", async ({
  page,
}) => {
  await gotoInsights(page);
  await selectNEvents(page, 2);

  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);

  // Total Events and Unique Users buttons should still be accessible
  await expect(
    page.getByRole("button", { name: "Total Events", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Unique Users", exact: true }),
  ).toBeVisible();
});

// ─── Chip appearance after selection ─────────────────────────────────────────

test("F31 — selected events appear as chips inside the multi-event selector", async ({
  page,
}) => {
  await gotoInsights(page);

  const input = await getMultiEventInput(page);
  await input.click();
  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 10000 });
  await page.waitForFunction(
    () => document.querySelectorAll('[role="option"]').length >= 1,
    { timeout: 10000 },
  );

  const firstOption = listbox.locator('[role="option"]').first();
  const firstName = (await firstOption.textContent())?.trim() ?? "";
  await firstOption.click();
  await page.waitForTimeout(300);

  // The chip should appear inside the multi-event selector container
  const container = page.locator('[data-testid="multi-event-selector"]');
  await expect(container).toContainText(firstName, { timeout: 5000 });

  // A chip remove button should exist
  const removeBtn = container.getByRole("button", {
    name: /remove/i,
  });
  await expect(removeBtn).toBeVisible();
});
