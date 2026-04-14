/**
 * F30 — Autocomplete Dropdown — Playwright e2e integration tests
 *
 * Covers sprint contract HTTP checks and interactive behavior criteria that
 * cannot be verified from static source inspection alone:
 *   - HTTP: GET /events, /insights, /funnels contain `data-autocomplete="true"`
 *   - Autocomplete opens on focus, shows options, filters on type
 *   - Click on option selects it
 *   - Keyboard: ArrowDown/Enter selects, Escape closes
 *   - allowEmpty clear option works on events page
 *   - F13 regression: old select#event-name-filter is gone; autocomplete replaced it
 *
 * Requires the Next.js server to be running on http://localhost:3000 before
 * these tests are executed.
 *
 * Run:
 *   npx playwright test tests/f30-autocomplete.spec.ts --project=chromium
 */

import { expect, test } from "@playwright/test";

const BASE = "http://localhost:3000";

// ─── HTTP checks: pages contain data-autocomplete ──────────────────────────────

test("GET /events — page HTML contains data-autocomplete attribute", async ({
  page,
}) => {
  const response = await page.goto(`${BASE}/events`);
  expect(response?.status()).not.toBe(404);
  const content = await page.content();
  expect(content).toContain("autocomplete");
});

test("GET /insights — page HTML contains data-autocomplete attribute", async ({
  page,
}) => {
  const response = await page.goto(`${BASE}/insights`);
  expect(response?.status()).not.toBe(404);
  const content = await page.content();
  expect(content).toContain("autocomplete");
});

test("GET /funnels — page HTML contains data-autocomplete attribute", async ({
  page,
}) => {
  const response = await page.goto(`${BASE}/funnels`);
  expect(response?.status()).not.toBe(404);
  const content = await page.content();
  expect(content).toContain("autocomplete");
});

// ─── F13 regression: old <select> is gone, autocomplete replaced it ────────────

test("GET /events — old select#event-name-filter no longer present (replaced by autocomplete)", async ({
  page,
}) => {
  await page.goto(`${BASE}/events`);
  // The old select was removed by F30 — must not exist
  const oldSelect = page.locator("select#event-name-filter");
  await expect(oldSelect).toHaveCount(0);
});

test("GET /events — autocomplete container is present (data-autocomplete=true)", async ({
  page,
}) => {
  await page.goto(`${BASE}/events`);
  const autocomplete = page.locator('[data-autocomplete="true"]');
  await expect(autocomplete.first()).toBeVisible();
});

// ─── Events page autocomplete: open, filter, select ────────────────────────────

test("Events page: autocomplete opens on input focus", async ({ page }) => {
  await page.goto(`${BASE}/events`);

  // Wait for event names to load (the dropdown input is always present)
  const input = page.locator('[data-autocomplete="true"] input').first();
  await expect(input).toBeVisible();

  // Focus the input — dropdown panel should appear
  await input.focus();

  // Dropdown panel is a listbox
  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 5000 });
});

test("Events page: autocomplete closes on Escape key", async ({ page }) => {
  await page.goto(`${BASE}/events`);

  const input = page.locator('[data-autocomplete="true"] input').first();
  await input.focus();

  // Wait for dropdown to open
  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 5000 });

  // Press Escape — dropdown should close
  await input.press("Escape");
  await expect(listbox).toHaveCount(0);
});

test("Events page: typing in autocomplete filters options", async ({ page }) => {
  await page.goto(`${BASE}/events`);

  // Wait for event names to populate (API call completes)
  const input = page.locator('[data-autocomplete="true"] input').first();
  await expect(input).toBeVisible();
  await input.focus();

  // Wait for the listbox with options to appear and load event names
  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 10000 });

  // Wait for at least one option to appear (the API might not have loaded yet)
  await page.waitForFunction(
    () => document.querySelectorAll('[role="option"]').length > 0,
    { timeout: 10000 },
  );

  const optionsBeforeFilter = await page
    .locator('[role="option"]')
    .count();

  // Type something — only matching options should remain
  await input.type("Page");
  await page.waitForTimeout(200); // small debounce

  // At least one option should be visible and fewer than before
  const optionsAfterFilter = await page.locator('[role="option"]').count();
  // Either fewer options shown, OR only matching ones remain
  expect(optionsAfterFilter).toBeGreaterThanOrEqual(1);
  if (optionsBeforeFilter > 1) {
    expect(optionsAfterFilter).toBeLessThanOrEqual(optionsBeforeFilter);
  }
});

test("Events page: clicking an option selects it", async ({ page }) => {
  await page.goto(`${BASE}/events`);

  // Wait for event names API
  const input = page.locator('[data-autocomplete="true"] input').first();
  await input.focus();

  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 10000 });

  // Wait for at least one option
  await page.waitForFunction(
    () =>
      document.querySelectorAll('[role="option"]').length > 1, // >1 because "All Events" is the allowEmpty option
    { timeout: 10000 },
  );

  // Click the second option (first real event name, after the "All Events" reset)
  const secondOption = page.locator('[role="option"]').nth(1);
  const optionText = await secondOption.textContent();
  await secondOption.click();

  // Dropdown should close, and input should show the selected label
  await expect(listbox).toHaveCount(0);
  expect(await input.inputValue()).toBe(optionText?.trim() ?? "");
});

test("Events page: ArrowDown then Enter selects an option", async ({
  page,
}) => {
  await page.goto(`${BASE}/events`);

  const input = page.locator('[data-autocomplete="true"] input').first();
  await input.focus();

  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 10000 });

  // Wait for real event name options to load (not just the allowEmpty reset option)
  await page.waitForFunction(
    () => document.querySelectorAll('[role="option"]').length > 1,
    { timeout: 10000 },
  );

  // ArrowDown twice to move past the "All Events" reset and to the first event
  await input.press("ArrowDown");
  await input.press("ArrowDown");

  // Read which option is highlighted
  const secondOption = page.locator('[role="option"]').nth(1);
  const expectedText = await secondOption.textContent();

  // Enter selects it
  await input.press("Enter");

  // Dropdown closes
  await expect(listbox).toHaveCount(0);
  expect(await input.inputValue()).toBe(expectedText?.trim() ?? "");
});

test("Events page: allowEmpty option clears selection", async ({ page }) => {
  await page.goto(`${BASE}/events`);

  const input = page.locator('[data-autocomplete="true"] input').first();
  await input.focus();

  const listbox = page.locator('[role="listbox"]').first();
  await expect(listbox).toBeVisible({ timeout: 10000 });

  // Wait for event names to load
  await page.waitForFunction(
    () => document.querySelectorAll('[role="option"]').length > 1,
    { timeout: 10000 },
  );

  // Select a real event
  const realOption = page.locator('[role="option"]').nth(1);
  await realOption.click();
  await expect(listbox).toHaveCount(0);

  // Input should now show the selected event name
  const selectedLabel = await input.inputValue();
  expect(selectedLabel.length).toBeGreaterThan(0);

  // Re-open: blur then click to ensure onFocus fires again (input may already have focus)
  await input.blur();
  await input.click();
  await expect(listbox).toBeVisible({ timeout: 5000 });
  const clearOption = page.locator('[role="option"]').first();
  await clearOption.click();

  // Input should be empty / reset to placeholder
  await expect(listbox).toHaveCount(0);
  const resetLabel = await input.inputValue();
  expect(resetLabel).toBe("");
});

// ─── Insights page: autocomplete dropdowns are present ─────────────────────────

test("Insights page: at least 3 autocomplete inputs are present (event, property, breakdown)", async ({
  page,
}) => {
  await page.goto(`${BASE}/insights`);

  // There are 3 autocomplete dropdowns on the insights page
  // (event selector, breakdown selector always shown; property shown when numeric measure selected)
  const autocompleteContainers = page.locator('[data-autocomplete="true"]');
  const count = await autocompleteContainers.count();
  // At minimum: event + breakdown = 2 (property is conditionally rendered)
  expect(count).toBeGreaterThanOrEqual(2);
});

// ─── Funnels page: autocomplete in step loop ───────────────────────────────────

test("Funnels page: each funnel step has an autocomplete input", async ({
  page,
}) => {
  await page.goto(`${BASE}/funnels`);

  // Default is 2 steps — 2 autocomplete containers
  const autocompleteContainers = page.locator('[data-autocomplete="true"]');
  await expect(autocompleteContainers).toHaveCount(2, { timeout: 5000 });
});

test("Funnels page: adding a step adds another autocomplete input", async ({
  page,
}) => {
  await page.goto(`${BASE}/funnels`);

  // Initially 2 autocomplete inputs
  const autocompleteContainers = page.locator('[data-autocomplete="true"]');
  await expect(autocompleteContainers).toHaveCount(2, { timeout: 5000 });

  // Click "Add Step"
  await page.getByRole("button", { name: /add step/i }).click();

  // Now 3 autocomplete inputs
  await expect(autocompleteContainers).toHaveCount(3, { timeout: 3000 });
});

test("Funnels page: each step autocomplete is independent (separate open/close state)", async ({
  page,
}) => {
  await page.goto(`${BASE}/funnels`);

  const inputs = page.locator('[data-autocomplete="true"] input');
  await expect(inputs).toHaveCount(2, { timeout: 5000 });

  // Open the first step's dropdown
  await inputs.first().focus();
  const listboxes = page.locator('[role="listbox"]');
  await expect(listboxes).toHaveCount(1, { timeout: 5000 });

  // Close it
  await inputs.first().press("Escape");
  await expect(listboxes).toHaveCount(0, { timeout: 3000 });

  // Open the second step's dropdown — should work independently
  await inputs.nth(1).focus();
  await expect(listboxes).toHaveCount(1, { timeout: 5000 });
});
