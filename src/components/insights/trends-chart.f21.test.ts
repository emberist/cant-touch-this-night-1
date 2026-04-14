/**
 * Unit tests for src/components/insights/trends-chart.tsx — F21 (Chart type switcher).
 *
 * Tests verify source-level contracts and module exports. Recharts requires DOM
 * APIs (SVG measurement) unavailable in Node, so rendering assertions belong in
 * integration/e2e tests.
 *
 * F21 sprint contract criteria covered:
 *   - File src/components/insights/trends-chart.tsx exists and exports ChartType
 *   - File src/components/insights/trends-chart.tsx contains BarChart usage
 *   - File src/components/insights/trends-chart.tsx contains AreaChart usage
 *   - File src/components/insights/trends-chart.tsx contains LineChart usage
 *   - Default export is a function (React component)
 *   - chartType prop defaults to "line" (source check)
 *   - All three chart types iterate over series (multi-series support)
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import TrendsChart from "./trends-chart";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const chartSource = readFileSync(
  resolve(__dirname, "trends-chart.tsx"),
  "utf-8",
);

// ---------------------------------------------------------------------------
// 1. Module exports
// ---------------------------------------------------------------------------

describe("TrendsChart — module exports", () => {
  it("default export is a function (React component)", () => {
    expect(typeof TrendsChart).toBe("function");
  });

  it("source file exports the ChartType type", () => {
    // Matches: export type ChartType = ...
    expect(chartSource).toMatch(/export\s+type\s+ChartType/);
  });

  it('ChartType includes "line" value', () => {
    expect(chartSource).toMatch(/["']line["']/);
  });

  it('ChartType includes "bar" value', () => {
    expect(chartSource).toMatch(/["']bar["']/);
  });

  it('ChartType includes "area" value', () => {
    expect(chartSource).toMatch(/["']area["']/);
  });
});

// ---------------------------------------------------------------------------
// 2. Chart type implementations present in source
// ---------------------------------------------------------------------------

describe("TrendsChart — chart type implementations", () => {
  it("source file uses BarChart (recharts bar chart)", () => {
    // Either import or JSX usage of BarChart
    expect(chartSource).toContain("BarChart");
  });

  it("source file uses AreaChart (recharts area chart)", () => {
    expect(chartSource).toContain("AreaChart");
  });

  it("source file uses LineChart (recharts line chart)", () => {
    expect(chartSource).toContain("LineChart");
  });
});

// ---------------------------------------------------------------------------
// 3. Default chart type is "line"
// ---------------------------------------------------------------------------

describe("TrendsChart — default chart type", () => {
  it('source file defaults chartType prop to "line"', () => {
    // Matches: chartType = "line" in the props destructure
    expect(chartSource).toMatch(/chartType\s*=\s*["']line["']/);
  });
});

// ---------------------------------------------------------------------------
// 4. Multi-series support across all chart types
// ---------------------------------------------------------------------------

describe("TrendsChart — multi-series support", () => {
  it("source file maps over series for Bar chart rendering", () => {
    // All chart branches must use series.map to render each series
    // At minimum series.map should appear multiple times (once per chart type)
    const seriesMapCount = (chartSource.match(/series\.map/g) ?? []).length;
    expect(seriesMapCount).toBeGreaterThanOrEqual(3);
  });

  it("source file uses CHART_COLORS palette for series coloring", () => {
    expect(chartSource).toContain("CHART_COLORS");
  });

  it("source file conditionally shows Legend for multi-series (series.length > 1)", () => {
    expect(chartSource).toMatch(/series\.length\s*>\s*1/);
  });

  it("source file uses Legend component", () => {
    expect(chartSource).toContain("Legend");
  });
});

// ---------------------------------------------------------------------------
// 5. Shared axis / tooltip across all chart types
// ---------------------------------------------------------------------------

describe("TrendsChart — shared axis and tooltip", () => {
  it("source file uses XAxis", () => {
    expect(chartSource).toContain("XAxis");
  });

  it("source file uses YAxis", () => {
    expect(chartSource).toContain("YAxis");
  });

  it("source file uses Tooltip", () => {
    expect(chartSource).toContain("Tooltip");
  });
});
