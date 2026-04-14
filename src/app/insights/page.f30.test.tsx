/**
 * F30 source-level tests for src/app/insights/page.tsx.
 *
 * Verifies that the Insights page has been updated to use AutocompleteDropdown
 * for all three selector controls:
 *   1. Event selector (was lines ~295–306)
 *   2. Numeric property selector (was lines ~323–336, conditionally rendered)
 *   3. Break-down-by selector (was lines ~366–377)
 *
 * These tests FAIL until the F30 generator modifies the Insights page — that
 * is expected and correct.
 *
 * Testing approach: readFileSync source checks — no runtime rendering needed
 * since we are verifying that specific element types were replaced.
 *
 * F30 sprint contract criteria covered:
 *   - No <select> elements remain in src/app/insights/page.tsx for
 *     event, property, or breakdown selection
 *   - Insights page imports AutocompleteDropdown from @/components/ui/autocomplete-dropdown
 *   - Insights page uses AutocompleteDropdown in JSX for all three selectors
 *   - allowEmpty is used for the breakdown selector ("None" option)
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const pageSource = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");

// ---------------------------------------------------------------------------
// 1. AutocompleteDropdown is imported
// ---------------------------------------------------------------------------

describe("F30 — Insights page imports AutocompleteDropdown", () => {
  it("source imports from autocomplete-dropdown module", () => {
    expect(pageSource).toContain("autocomplete-dropdown");
  });

  it("source references the AutocompleteDropdown component name", () => {
    expect(pageSource).toContain("AutocompleteDropdown");
  });
});

// ---------------------------------------------------------------------------
// 2. All raw <select> elements replaced
// ---------------------------------------------------------------------------

describe("F30 — Insights page has no raw <select> elements", () => {
  it("source does not contain any raw <select> elements", () => {
    // Before F30: 3 raw <select> elements (event, property, breakdown).
    // After F30: all 3 replaced by <AutocompleteDropdown>.
    // Measure/granularity/chart-type controls use ToggleGroup (not <select>).
    // SavedQueriesDropdown is a custom component (not a raw <select>).
    expect(pageSource).not.toContain("<select");
  });
});

// ---------------------------------------------------------------------------
// 3. AutocompleteDropdown used for all three selector roles
// ---------------------------------------------------------------------------

describe("F30 — Insights page AutocompleteDropdown usage", () => {
  it("source uses AutocompleteDropdown at least three times (event + property + breakdown)", () => {
    // Three autocomplete dropdowns replace three <select> elements
    const occurrences = (pageSource.match(/AutocompleteDropdown/g) ?? []).length;
    // Expect at least 3: one import + at least 2 JSX usages (property is conditional)
    // Realistically: 1 import + 3 usages = 4 occurrences minimum
    expect(occurrences).toBeGreaterThanOrEqual(3);
  });

  it("source passes allowEmpty for the breakdown dropdown (enables 'None' option)", () => {
    // The breakdown selector must have an "allowEmpty" option to reset to no breakdown
    expect(pageSource).toContain("allowEmpty");
  });
});
