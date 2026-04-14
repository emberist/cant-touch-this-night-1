/**
 * Unit tests for src/app/insights/page.tsx — F21 (Chart type switcher).
 *
 * Testing approach mirrors existing page.test.tsx / page.f20.test.tsx patterns:
 *   - readFileSync checks verify source-level contracts (state vars, constants)
 *   - renderToStaticMarkup checks verify what the initial HTML contains
 *
 * F21 sprint contract criteria covered:
 *   - Source file contains CHART_TYPE_OPTIONS with "line", "bar", and "area" values
 *   - Source file contains chartType state initialized to "line" (default)
 *   - Source file contains <ToggleGroup with CHART_TYPE_OPTIONS (chart type switcher UI)
 *   - Source file passes chartType prop to TrendsChart
 *   - Initial render exposes "Line", "Bar", and "Area" option labels
 *   - Initial render contains a "Chart type" label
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
// 1. CHART_TYPE_OPTIONS constant
// ---------------------------------------------------------------------------

describe("F21 — CHART_TYPE_OPTIONS constant", () => {
  it("source file declares CHART_TYPE_OPTIONS", () => {
    expect(pageSource).toContain("CHART_TYPE_OPTIONS");
  });

  it('CHART_TYPE_OPTIONS includes "line" value', () => {
    // Matches: value: "line" inside CHART_TYPE_OPTIONS
    expect(pageSource).toMatch(/["']line["']/);
  });

  it('CHART_TYPE_OPTIONS includes "bar" value', () => {
    expect(pageSource).toMatch(/["']bar["']/);
  });

  it('CHART_TYPE_OPTIONS includes "area" value', () => {
    expect(pageSource).toMatch(/["']area["']/);
  });

  it("CHART_TYPE_OPTIONS has exactly three entries (line, bar, area)", () => {
    // Find the CHART_TYPE_OPTIONS block and verify it spans three entries.
    // Strategy: count "value:" occurrences between the CHART_TYPE_OPTIONS
    // declaration and the first closing bracket pair after it.
    const startIdx = pageSource.indexOf("CHART_TYPE_OPTIONS");
    expect(startIdx).toBeGreaterThan(-1);
    const block = pageSource.slice(startIdx, startIdx + 300);
    // There should be exactly three { label: ..., value: ... } objects
    const valueMatches = block.match(/value\s*:\s*["'](line|bar|area)["']/g) ?? [];
    expect(valueMatches.length).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// 2. chartType state initialized to "line"
// ---------------------------------------------------------------------------

describe("F21 — chartType state default", () => {
  it("source file declares a chartType state variable", () => {
    expect(pageSource).toMatch(/chartType/);
  });

  it("source file declares setChartType setter", () => {
    expect(pageSource).toMatch(/setChartType/);
  });

  it('source file initializes chartType state to "line"', () => {
    // Matches: useState<ChartType>("line") or useState("line") assigned to chartType
    expect(pageSource).toMatch(/chartType[^=]*=\s*useState[^(]*\(\s*["']line["']\s*\)/);
  });
});

// ---------------------------------------------------------------------------
// 3. ToggleGroup wired to CHART_TYPE_OPTIONS
// ---------------------------------------------------------------------------

describe("F21 — ToggleGroup chart type switcher in source", () => {
  it("source file uses <ToggleGroup for chart type control", () => {
    expect(pageSource).toContain("ToggleGroup");
  });

  it("source file passes CHART_TYPE_OPTIONS to a ToggleGroup", () => {
    // The ToggleGroup options prop receives CHART_TYPE_OPTIONS
    expect(pageSource).toMatch(/options\s*=\s*\{CHART_TYPE_OPTIONS\}/);
  });

  it("source file binds chartType value to the ToggleGroup", () => {
    // value={chartType} on the chart type ToggleGroup
    expect(pageSource).toMatch(/value\s*=\s*\{chartType\}/);
  });

  it("source file binds setChartType as the ToggleGroup onChange handler", () => {
    expect(pageSource).toMatch(/onChange\s*=\s*\{setChartType\}/);
  });
});

// ---------------------------------------------------------------------------
// 4. chartType prop passed to TrendsChart
// ---------------------------------------------------------------------------

describe("F21 — chartType prop passed to TrendsChart", () => {
  it("source file passes chartType prop to TrendsChart", () => {
    // Matches: chartType={chartType} or chartType={...} on TrendsChart JSX
    expect(pageSource).toMatch(/chartType\s*=\s*\{chartType\}/);
  });
});

// ---------------------------------------------------------------------------
// 5. Initial render — "Chart type" label visible
// ---------------------------------------------------------------------------

describe("F21 — initial render chart type label", () => {
  it('source file contains "Chart type" label text', () => {
    expect(pageSource.toLowerCase()).toContain("chart type");
  });

  it('initial render contains a "Chart type" label', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("chart type");
  });
});

// ---------------------------------------------------------------------------
// 6. Initial render — all three chart type option labels present
// ---------------------------------------------------------------------------

describe("F21 — initial render chart type options", () => {
  it('initial render contains "Line" chart type option', () => {
    const html = renderPage();
    // Match "Line" as a standalone word (not "LineChart" or "line" lowercase only)
    expect(html).toMatch(/\bLine\b/);
  });

  it('initial render contains "Bar" chart type option', () => {
    const html = renderPage();
    expect(html).toMatch(/\bBar\b/);
  });

  it('initial render contains "Area" chart type option', () => {
    const html = renderPage();
    expect(html).toMatch(/\bArea\b/);
  });
});

// ---------------------------------------------------------------------------
// 7. Regression — existing controls still present
// ---------------------------------------------------------------------------

describe("F21 — regression: existing controls unaffected", () => {
  it('initial render still contains "Total Events" measure option', () => {
    const html = renderPage();
    expect(html).toContain("Total Events");
  });

  it('initial render still contains "Unique Users" measure option', () => {
    const html = renderPage();
    expect(html).toContain("Unique Users");
  });

  it('initial render still contains "Daily" granularity option', () => {
    const html = renderPage();
    expect(html).toContain("Daily");
  });

  it('initial render still contains "Weekly" granularity option', () => {
    const html = renderPage();
    expect(html).toContain("Weekly");
  });

  it('initial render still contains "Break down by" label (F20 regression)', () => {
    const html = renderPage();
    expect(html.toLowerCase()).toContain("break down by");
  });
});
