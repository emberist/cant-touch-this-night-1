/**
 * F31 — Insights page source analysis tests (Vitest).
 *
 * Verifies that `src/app/insights/page.tsx` has been updated for F31:
 * multi-event selection, parallel fetching, breakdown mutual exclusion,
 * backward-compatible saved-query loading, and regressions from F12/F29.
 *
 * The test environment is Node — React components cannot be rendered here.
 * All assertions use readFileSync on the source file.
 *
 * These tests will fail until the generator modifies the Insights page —
 * that is expected and correct for a TDD workflow.
 *
 * Test runner:
 *   pnpm vitest run tests/unit/f31-insights-page.test.ts
 *   pnpm vitest run                   (all Vitest tests)
 *
 * Sprint contract criteria covered:
 *   - src/app/insights/page.tsx contains selectedEvents state variable
 *   - src/app/insights/page.tsx imports MultiAutocompleteDropdown
 *   - src/app/insights/page.tsx contains Promise.all (parallel fetching)
 *   - src/app/insights/page.tsx contains data-testid="multi-event-selector"
 *     or renders MultiAutocompleteDropdown component
 *   - src/app/insights/page.tsx imports MAX_MULTI_EVENTS from constants
 *   - src/app/insights/page.tsx disables/clears breakdown when > 1 event selected
 *   - getCurrentConfig() includes selectedEvents field
 *   - handleLoad() handles both old selectedEvent (string) and new selectedEvents (array)
 *   - [regression] data-testid="page-insights" still present
 *   - [regression] "Total Events" measure option still present
 *   - [regression] "Unique Users" measure option still present
 *   - [regression] SavedQueriesDropdown still present (F29 integration intact)
 */

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PAGE_PATH = "src/app/insights/page.tsx";

function fromRoot(relativePath: string): string {
  return resolve(__dirname, "../../", relativePath);
}

function read(): string {
  return readFileSync(fromRoot(PAGE_PATH), "utf-8");
}

// ---------------------------------------------------------------------------
// Multi-event state
// ---------------------------------------------------------------------------

describe("Insights page — multi-event state (F31)", () => {
  it("contains selectedEvents state (string array, not a single string)", () => {
    const source = read();
    // Must replace the old `selectedEvent` string state with `selectedEvents` array
    expect(source).toMatch(/selectedEvents/);
  });

  it("selectedEvents is initialised as an array (useState<string\\[\\]>)", () => {
    const source = read();
    // The state initializer must be an array literal, not a string literal
    expect(source).toMatch(
      /useState\s*<\s*string\s*\[\]\s*>|selectedEvents.*\[\]/,
    );
  });

  it("does NOT still use the old single selectedEvent state pattern", () => {
    const source = read();
    // The old pattern was: useState<string>("") for a single event
    // After F31 this must be replaced. We check that selectedEvent as a
    // standalone state declaration no longer exists (selectedEvents is fine).
    // Allow selectedEvent inside comments, config compatibility, or type names.
    const hasOldSingleState =
      /const\s*\[\s*selectedEvent\s*,\s*setSelectedEvent\s*\]/.test(source);
    expect(hasOldSingleState).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// MultiAutocompleteDropdown import and usage
// ---------------------------------------------------------------------------

describe("Insights page — MultiAutocompleteDropdown integration (F31)", () => {
  it("imports MultiAutocompleteDropdown component", () => {
    const source = read();
    expect(source).toContain("MultiAutocompleteDropdown");
  });

  it("imports from multi-autocomplete-dropdown module", () => {
    const source = read();
    expect(source).toContain("multi-autocomplete-dropdown");
  });

  it("renders <MultiAutocompleteDropdown in JSX", () => {
    const source = read();
    expect(source).toMatch(/<MultiAutocompleteDropdown/);
  });

  it('contains data-testid="multi-event-selector" or passes it as a prop', () => {
    const source = read();
    // The multi-select component or its wrapper must carry this testid
    const hasTestId =
      source.includes('data-testid="multi-event-selector"') ||
      source.includes("multi-event-selector");
    expect(hasTestId).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// MAX_MULTI_EVENTS constant import
// ---------------------------------------------------------------------------

describe("Insights page — MAX_MULTI_EVENTS import (F31)", () => {
  it("imports MAX_MULTI_EVENTS from @/lib/constants", () => {
    const source = read();
    expect(source).toContain("MAX_MULTI_EVENTS");
  });

  it("passes MAX_MULTI_EVENTS as the max prop to the multi-select component", () => {
    const source = read();
    // The max prop should reference MAX_MULTI_EVENTS so the cap is data-driven
    expect(source).toMatch(/max.*MAX_MULTI_EVENTS|MAX_MULTI_EVENTS.*max/);
  });
});

// ---------------------------------------------------------------------------
// Parallel fetching with Promise.all
// ---------------------------------------------------------------------------

describe("Insights page — parallel multi-event fetching (F31)", () => {
  it("contains Promise.all (parallel fetch for multiple events)", () => {
    const source = read();
    expect(source).toContain("Promise.all");
  });

  it("maps over selectedEvents to build parallel fetch calls", () => {
    const source = read();
    // Multi-event fetching iterates over selectedEvents and calls fetch per event
    expect(source).toMatch(/selectedEvents\.(map|forEach)/);
  });
});

// ---------------------------------------------------------------------------
// Breakdown mutual exclusion
// ---------------------------------------------------------------------------

describe("Insights page — breakdown disabled when multi-event (F31)", () => {
  it("references selectedEvents.length in the breakdown logic", () => {
    const source = read();
    // The guard that disables breakdown must check selectedEvents.length
    expect(source).toMatch(/selectedEvents\.length/);
  });

  it("disables breakdown when more than one event is selected (> 1 guard)", () => {
    const source = read();
    // Expect a conditional that gates breakdown on selectedEvents.length > 1
    expect(source).toMatch(/selectedEvents\.length\s*[>!]=?\s*1/);
  });

  it("clears breakdownBy when switching to multi-event mode", () => {
    const source = read();
    // When multiple events are selected, breakdownBy must be reset to ""
    expect(source).toMatch(/setBreakdownBy\s*\(\s*["']{2}\s*\)|breakdownBy.*""/);
  });
});

// ---------------------------------------------------------------------------
// getCurrentConfig — F31 fields
// ---------------------------------------------------------------------------

describe("Insights page — getCurrentConfig includes selectedEvents (F31)", () => {
  it("getCurrentConfig function exists", () => {
    const source = read();
    expect(source).toContain("getCurrentConfig");
  });

  it("getCurrentConfig returns selectedEvents field", () => {
    const source = read();
    // The config object returned by getCurrentConfig must include selectedEvents
    // so saved queries preserve the multi-event selection.
    expect(source).toMatch(/getCurrentConfig[\s\S]{0,500}selectedEvents/);
  });
});

// ---------------------------------------------------------------------------
// handleLoad — backward compatibility
// ---------------------------------------------------------------------------

describe("Insights page — handleLoad backward compatibility (F31)", () => {
  it("handleLoad exists", () => {
    const source = read();
    expect(source).toContain("handleLoad");
  });

  it("handleLoad handles selectedEvents array from new saved-query format", () => {
    const source = read();
    // Must restore selectedEvents array when loading a post-F31 saved query
    expect(source).toMatch(/handleLoad[\s\S]{0,1000}selectedEvents/);
  });

  it("handleLoad handles legacy selectedEvent string for backward compatibility", () => {
    const source = read();
    // Old saved queries stored selectedEvent as a string.
    // handleLoad must still support this shape to avoid breaking existing saves.
    expect(source).toMatch(
      /selectedEvent[^s]|"selectedEvent"|'selectedEvent'/,
    );
  });
});

// ---------------------------------------------------------------------------
// Regression: F12 / existing Insights functionality preserved
// ---------------------------------------------------------------------------

describe("Insights page — F12 regression checks", () => {
  it('data-testid="page-insights" still present (page header regression)', () => {
    const source = read();
    expect(source).toContain('data-testid="page-insights"');
  });

  it('"Total Events" measure option still present', () => {
    const source = read();
    expect(source).toContain("Total Events");
  });

  it('"Unique Users" measure option still present', () => {
    const source = read();
    expect(source).toContain("Unique Users");
  });

  it("TrendsChart component is still imported and used", () => {
    const source = read();
    expect(source).toContain("TrendsChart");
  });

  it("Granularity toggle (Daily / Weekly) is still present", () => {
    const source = read();
    expect(source).toContain("Daily");
    expect(source).toContain("Weekly");
  });

  it("Date range presets (7d, 30d, 90d) logic still present", () => {
    const source = read();
    expect(source).toContain("DATE_RANGE_PRESETS");
  });
});

// ---------------------------------------------------------------------------
// Regression: F29 SavedQueriesDropdown integration preserved
// ---------------------------------------------------------------------------

describe("Insights page — F29 regression checks", () => {
  it("SavedQueriesDropdown is still imported and rendered", () => {
    const source = read();
    expect(source).toContain("SavedQueriesDropdown");
    expect(source).toMatch(/<SavedQueriesDropdown/);
  });

  it("type='trends' is still passed to SavedQueriesDropdown", () => {
    const source = read();
    expect(source).toMatch(/type=["']trends["']/);
  });
});

// ---------------------------------------------------------------------------
// Regression: F30 autocomplete — single-select for other controls preserved
// ---------------------------------------------------------------------------

describe("Insights page — F30 regression checks", () => {
  it("AutocompleteDropdown (single-select) is still used for non-event selectors", () => {
    const source = read();
    // AutocompleteDropdown should still be imported for property/breakdown selectors
    expect(source).toContain("AutocompleteDropdown");
  });
});
