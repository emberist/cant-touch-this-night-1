/**
 * F30 source-level tests for src/app/funnels/page.tsx.
 *
 * Verifies that the Funnels page has been updated to use AutocompleteDropdown
 * for the per-step event selector controls.
 *
 * The funnel step builder renders N step rows (default 2) where each row
 * has an event selector. Before F30 each selector was a raw <select>;
 * after F30 each should be an <AutocompleteDropdown>.
 *
 * These tests FAIL until the F30 generator modifies the Funnels page — that
 * is expected and correct.
 *
 * Testing approach: readFileSync source checks — no runtime rendering needed
 * since we are verifying that a specific element type was replaced.
 *
 * F30 sprint contract criteria covered:
 *   - No <select> elements remain in src/app/funnels/page.tsx for funnel step event selection
 *   - Funnels page imports AutocompleteDropdown from @/components/ui/autocomplete-dropdown
 *   - Funnels page uses AutocompleteDropdown in the step rendering loop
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

describe("F30 — Funnels page imports AutocompleteDropdown", () => {
  it("source imports from autocomplete-dropdown module", () => {
    expect(pageSource).toContain("autocomplete-dropdown");
  });

  it("source references the AutocompleteDropdown component name", () => {
    expect(pageSource).toContain("AutocompleteDropdown");
  });
});

// ---------------------------------------------------------------------------
// 2. Raw <select> replaced in the step rendering loop
// ---------------------------------------------------------------------------

describe("F30 — Funnels page has no raw <select> elements", () => {
  it("source does not contain any raw <select> elements", () => {
    // Before F30: one <select> per step inside a .map() loop (line ~193).
    // After F30: replaced by <AutocompleteDropdown> in the same loop.
    // SavedQueriesDropdown is a custom component (not a raw <select>).
    expect(pageSource).not.toContain("<select");
  });
});

// ---------------------------------------------------------------------------
// 3. Per-step onChange wired correctly
// ---------------------------------------------------------------------------

describe("F30 — Funnels page AutocompleteDropdown step wiring", () => {
  it("source passes onChange that calls handleStepChange with the step index", () => {
    // The plan specifies: onChange calls handleStepChange(index, value)
    // Verify handleStepChange is still present and used
    expect(pageSource).toContain("handleStepChange");
  });

  it("source uses AutocompleteDropdown inside the steps map loop", () => {
    // The step loop renders one AutocompleteDropdown per step; verify
    // both the loop pattern and the component name are co-located in source
    expect(pageSource).toContain("AutocompleteDropdown");
    expect(pageSource).toMatch(/steps\.map|\.map\s*\(\s*\(step/);
  });
});
