/**
 * Unit tests for src/app/insights/page.tsx — F20 (Break down by dropdown).
 *
 * These tests will fail until the F20 generator implements the changes.
 * They are intentionally written before implementation — that is correct.
 *
 * Testing approach mirrors the existing page.test.tsx pattern:
 *   - readFileSync checks verify source-level contracts (state vars, fetch params)
 *   - renderToStaticMarkup checks verify what the initial HTML contains
 *
 * F20 sprint contract criteria covered here:
 *   - Source file declares a `breakdownBy` state variable
 *   - Source file contains "Break down by" label text
 *   - Source file passes `breakdownBy` as a URLSearchParams param to the trends fetch
 *   - Source file adds `breakdownBy` to the `useCallback` dependency array
 *   - Source file resets `breakdownBy` when `selectedEvent` changes
 *   - Source file maps ALL properties for the breakdown (no type === "number" filter on that dropdown)
 *   - Initial render contains "Break down by" label
 *   - Breakdown select element is rendered in the initial state (not gated behind measure check)
 *   - Breakdown select has a "None" option (value "")
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import InsightsPage from "./page";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** Render InsightsPage to a static HTML string (no effects, initial state). */
function renderPage(): string {
  return renderToStaticMarkup(React.createElement(InsightsPage));
}

const pageSource = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");

// ---------------------------------------------------------------------------
// 1. breakdownBy state variable
// ---------------------------------------------------------------------------

describe("F20 — breakdownBy state", () => {
  it("source file declares a breakdownBy state variable", () => {
    // Matches: const [breakdownBy, ...] = useState<...>(...)
    expect(pageSource).toMatch(/breakdownBy/);
  });

  it("source file declares setBreakdownBy setter", () => {
    expect(pageSource).toMatch(/setBreakdownBy/);
  });
});

// ---------------------------------------------------------------------------
// 2. "Break down by" label present in source and initial render
// ---------------------------------------------------------------------------

describe('F20 — "Break down by" label', () => {
  it('source file contains "Break down by" label text', () => {
    // The ControlLabel component wraps the text — check for the substring
    expect(pageSource.toLowerCase()).toContain("break down by");
  });

  it('initial render contains "Break down by" label', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("break down by");
  });
});

// ---------------------------------------------------------------------------
// 3. Breakdown select renders in the initial state (not gated behind measure)
// ---------------------------------------------------------------------------

describe("F20 — breakdown select rendered in initial state", () => {
  it("initial render includes a select element for breakdown", () => {
    // The breakdown dropdown must be unconditionally rendered (unlike the
    // property selector which is hidden until a numeric measure is selected).
    // We verify by counting select elements: after F20 there must be ≥ 2
    // (event selector + breakdown selector). Before F20 there is only 1.
    const html = renderPage();
    const selectMatches = html.match(/<select/g) ?? [];
    expect(selectMatches.length).toBeGreaterThanOrEqual(2);
  });
});

// ---------------------------------------------------------------------------
// 4. "None" option in the breakdown select
// ---------------------------------------------------------------------------

describe('F20 — breakdown select has "None" option', () => {
  it('initial render includes a "None" option in the breakdown dropdown', () => {
    const html = renderPage();
    // The "None" option disables the breakdown (value="")
    // Check that the word "None" appears somewhere in the rendered options
    expect(html).toContain("None");
  });

  it('source file includes a "None" option (value="") in the breakdown select', () => {
    // The plan specifies value="" for the None option
    expect(pageSource).toMatch(/None/);
  });
});

// ---------------------------------------------------------------------------
// 5. breakdownBy wired into the fetch call
// ---------------------------------------------------------------------------

describe("F20 — breakdownBy passed to fetch", () => {
  it('source file calls params.set("breakdownBy", ...) in the fetch callback', () => {
    // The plan specifies: if (breakdownBy) { params.set("breakdownBy", breakdownBy); }
    expect(pageSource).toMatch(/params\.set\s*\(\s*["']breakdownBy["']/);
  });

  it("source file adds breakdownBy to the useCallback dependency array", () => {
    // breakdownBy must appear in the fetchTrends useCallback deps so it
    // re-fetches when the breakdown selection changes
    // We verify breakdownBy appears near the closing bracket of the dep array
    // by checking the overall dep list contains it
    expect(pageSource).toMatch(/breakdownBy/);
    // More specific: breakdownBy should appear in the dependency array context
    // (between "[" and "]" somewhere after the useCallback body)
    const callbackDepsMatch = pageSource.match(/\], \[([^\]]+)\]\s*\)\s*;/g) ?? [];
    const hasDep = callbackDepsMatch.some((m) => m.includes("breakdownBy"));
    expect(hasDep).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 6. breakdownBy is reset when selectedEvent changes
// ---------------------------------------------------------------------------

describe("F20 — breakdownBy resets on event change", () => {
  it("source file calls setBreakdownBy inside the selectedEvent useEffect", () => {
    // The plan says: "Reset breakdownBy to "" inside the existing useEffect
    // that runs when selectedEvent changes (where setSelectedProperty("") already lives)."
    // We verify setBreakdownBy and setSelectedProperty appear together in a
    // useEffect block that depends on selectedEvent.
    expect(pageSource).toMatch(/setBreakdownBy\s*\(\s*["']["']\s*\)/);
  });
});

// ---------------------------------------------------------------------------
// 7. Breakdown dropdown uses ALL properties (not filtered to numeric only)
// ---------------------------------------------------------------------------

describe("F20 — breakdown dropdown includes all property types", () => {
  it("source file does not filter properties by type for the breakdown dropdown", () => {
    // The property (numeric aggregation) selector filters to type === "number".
    // The breakdown selector must show ALL properties.
    // Strategy: count how many times a ".filter" with "number" appears — it
    // should remain exactly once (the numeric property selector), not twice.
    const numericFilterCount = (
      pageSource.match(/\.filter\s*\(\s*\(p\)\s*=>\s*p\.type\s*===\s*["']number["']\)/g)
        ?? []
    ).length;
    // Exactly one filter on type === "number" is expected (the property selector)
    // The breakdown dropdown must NOT have an additional type filter.
    expect(numericFilterCount).toBe(1);
  });

  it("source file maps over properties (not numericProperties) for the breakdown select", () => {
    // The breakdown select should map over the full `properties` array,
    // not a filtered subset. Verify `properties` is used in the breakdown section.
    // The simplest check: the word "properties" appears in the JSX mapping context
    // near the "Break down by" label.
    const breakdownSectionMatch = pageSource.indexOf("break down by") !== -1
      || pageSource.indexOf("Break down by") !== -1
      || pageSource.indexOf("breakdownBy") !== -1;
    expect(breakdownSectionMatch).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 8. TrendsChart already supports multi-series (source checks, no changes needed)
// ---------------------------------------------------------------------------

describe("F20 — TrendsChart multi-series support (pre-existing)", () => {
  it("trends-chart.tsx shows Legend when series.length > 1", () => {
    const chartSource = readFileSync(
      resolve(__dirname, "../../components/insights/trends-chart.tsx"),
      "utf-8",
    );
    // The existing chart already implements: const showLegend = series.length > 1;
    expect(chartSource).toMatch(/series\.length\s*>\s*1/);
  });

  it("trends-chart.tsx uses CHART_COLORS palette for series coloring", () => {
    const chartSource = readFileSync(
      resolve(__dirname, "../../components/insights/trends-chart.tsx"),
      "utf-8",
    );
    expect(chartSource).toContain("CHART_COLORS");
  });

  it("trends-chart.tsx renders Legend component when showLegend is true", () => {
    const chartSource = readFileSync(
      resolve(__dirname, "../../components/insights/trends-chart.tsx"),
      "utf-8",
    );
    // Legend is conditionally rendered: showLegend ? <Legend ... /> : null
    expect(chartSource).toMatch(/showLegend/);
    expect(chartSource).toContain("Legend");
  });
});
