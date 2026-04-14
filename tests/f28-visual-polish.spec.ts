/**
 * F28 — Visual Polish — Playwright e2e integration tests
 *
 * Covers the HTTP check criteria from features/F28-plan.md that require a
 * running Next.js server:
 *   - GET /events  → response contains data-testid="page-events"
 *   - GET /insights → response contains data-testid="page-insights"
 *   - GET /funnels  → response contains data-testid="page-funnels"
 *   - GET /users    → response contains data-testid="page-users"
 *
 * Requires the Next.js dev server running at http://localhost:3000.
 *
 * Run:
 *   npx playwright test tests/f28-visual-polish.spec.ts --project=chromium
 */

import { expect, test } from "@playwright/test";

const BASE = "http://localhost:3000";

test('GET /events — page shell contains data-testid="page-events"', async ({
  page,
}) => {
  await page.goto(`${BASE}/events`);
  await expect(page.locator('[data-testid="page-events"]')).toBeVisible();
});

test('GET /insights — page shell contains data-testid="page-insights"', async ({
  page,
}) => {
  await page.goto(`${BASE}/insights`);
  await expect(page.locator('[data-testid="page-insights"]')).toBeVisible();
});

test('GET /funnels — page shell contains data-testid="page-funnels"', async ({
  page,
}) => {
  await page.goto(`${BASE}/funnels`);
  await expect(page.locator('[data-testid="page-funnels"]')).toBeVisible();
});

test('GET /users — page shell contains data-testid="page-users"', async ({
  page,
}) => {
  await page.goto(`${BASE}/users`);
  await expect(page.locator('[data-testid="page-users"]')).toBeVisible();
});
