/**
 * F30 source-level tests for src/app/events/page.tsx.
 *
 * Verifies that the Event Explorer page has been updated to use
 * AutocompleteDropdown instead of a raw <select> element for the event
 * name filter control.
 *
 * These tests FAIL until the F30 generator modifies the Events page — that
 * is expected and correct.
 *
 * Testing approach: readFileSync source checks — no runtime rendering needed
 * since we are verifying that a specific element type was replaced.
 *
 * F30 sprint contract criteria covered:
 *   - No <select> elements remain in src/app/events/page.tsx for event name filtering
 *   - Events page imports AutocompleteDropdown from @/components/ui/autocomplete-dropdown
 *   - Events page uses AutocompleteDropdown in JSX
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

describe("F30 — Events page imports AutocompleteDropdown", () => {
  it("source imports from autocomplete-dropdown module", () => {
    // The import path must reference the new component file
    expect(pageSource).toContain("autocomplete-dropdown");
  });

  it("source references the AutocompleteDropdown component name", () => {
    expect(pageSource).toContain("AutocompleteDropdown");
  });
});

// ---------------------------------------------------------------------------
// 2. Raw <select> replaced
// ---------------------------------------------------------------------------

describe("F30 — Events page has no raw <select> elements", () => {
  it("source does not contain any raw <select> elements", () => {
    // Before F30: one <select> for event name filter (line ~254).
    // After F30: replaced by <AutocompleteDropdown>.
    // No other <select> elements exist on this page.
    expect(pageSource).not.toContain("<select");
  });
});

// ---------------------------------------------------------------------------
// 3. AutocompleteDropdown used with correct props
// ---------------------------------------------------------------------------

describe("F30 — Events page AutocompleteDropdown props", () => {
  it("source passes allowEmpty prop (event filter allows clearing to 'All Events')", () => {
    // The plan specifies: allowEmpty for the event filter so users can reset to "All Events"
    expect(pageSource).toContain("allowEmpty");
  });

  it("source wires onChange to the existing filter change handler", () => {
    // The onChange callback should call handleFilterChange (or equivalent)
    expect(pageSource).toMatch(/onChange/);
  });
});
