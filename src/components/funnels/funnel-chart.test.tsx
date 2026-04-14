/**
 * Unit tests for src/components/funnels/funnel-chart.tsx (F23).
 *
 * FunnelChart is a presentational component that accepts FunnelStep[] and
 * overallConversion: number as props. It renders a horizontal bar visualization
 * with step labels, user counts, conversion rate annotations between steps,
 * and a prominent overall conversion summary.
 *
 * renderToStaticMarkup is safe here because FunnelChart is purely presentational
 * (no data fetching, no side effects). Initial state = full render with supplied props.
 *
 * F23 sprint contract criteria covered:
 *   - File src/components/funnels/funnel-chart.tsx exists and exports FunnelChart
 *   - Renders event name for each step
 *   - Renders user count for each step
 *   - Renders conversion rates between consecutive steps
 *   - Renders overall conversion rate (label + value)
 *   - Steps appear in order (step 1 before step 2 before step 3)
 *   - Handles empty steps array without throwing
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { FunnelStep } from "@/lib/types/api";

// This import will fail until the generator creates funnel-chart.tsx —
// that is expected and correct.
import FunnelChart from "./funnel-chart";

// ---------------------------------------------------------------------------
// Sample data matching FunnelStep interface
// ---------------------------------------------------------------------------

const sampleSteps: FunnelStep[] = [
  {
    stepNumber: 1,
    eventName: "Page Viewed",
    count: 1000,
    conversionFromPrevious: 100,
    conversionFromFirst: 100,
  },
  {
    stepNumber: 2,
    eventName: "Signup Started",
    count: 400,
    conversionFromPrevious: 40,
    conversionFromFirst: 40,
  },
  {
    stepNumber: 3,
    eventName: "Signup Completed",
    count: 200,
    conversionFromPrevious: 50,
    conversionFromFirst: 20,
  },
];

function renderChart(
  steps: FunnelStep[] = sampleSteps,
  overallConversion = 20,
): string {
  return renderToStaticMarkup(
    React.createElement(FunnelChart, { steps, overallConversion }),
  );
}

// ---------------------------------------------------------------------------
// 1. Export
// ---------------------------------------------------------------------------

describe("FunnelChart export", () => {
  it("exports a function component (default export)", () => {
    expect(typeof FunnelChart).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 2. Step event names
// ---------------------------------------------------------------------------

describe("FunnelChart step names", () => {
  it("renders the event name for step 1", () => {
    const html = renderChart();
    expect(html).toContain("Page Viewed");
  });

  it("renders the event name for step 2", () => {
    const html = renderChart();
    expect(html).toContain("Signup Started");
  });

  it("renders the event name for the last step", () => {
    const html = renderChart();
    expect(html).toContain("Signup Completed");
  });
});

// ---------------------------------------------------------------------------
// 3. Step user counts
// ---------------------------------------------------------------------------

describe("FunnelChart step counts", () => {
  it("renders the user count for step 1 (1000)", () => {
    const html = renderChart();
    expect(html).toContain("1000");
  });

  it("renders the user count for step 2 (400)", () => {
    const html = renderChart();
    expect(html).toContain("400");
  });

  it("renders the user count for the last step (200)", () => {
    const html = renderChart();
    expect(html).toContain("200");
  });
});

// ---------------------------------------------------------------------------
// 4. Conversion rates between steps
// ---------------------------------------------------------------------------

describe("FunnelChart conversion rates between steps", () => {
  it("renders the step-2 conversion rate (40%)", () => {
    const html = renderChart();
    // Accepts "40%", "40.0%", "40.00 %", etc.
    expect(html).toMatch(/40(\.\d+)?\s*%/);
  });

  it("renders the step-3 conversion rate (50%)", () => {
    const html = renderChart();
    expect(html).toMatch(/50(\.\d+)?\s*%/);
  });
});

// ---------------------------------------------------------------------------
// 5. Overall conversion rate
// ---------------------------------------------------------------------------

describe("FunnelChart overall conversion", () => {
  it('renders an "overall" conversion label', () => {
    const html = renderChart();
    expect(html.toLowerCase()).toContain("overall");
  });

  it("renders the overall conversion value (20%)", () => {
    const html = renderChart();
    // The overall value (20) must appear somewhere alongside a % sign.
    // We check them independently to avoid false negatives from formatting.
    expect(html).toContain("20");
    expect(html).toContain("%");
  });

  it("reflects a different overallConversion when prop changes", () => {
    const html = renderChart(sampleSteps, 35);
    expect(html).toContain("35");
  });
});

// ---------------------------------------------------------------------------
// 6. Step ordering — step 1 must precede step 2, step 2 must precede step 3
// ---------------------------------------------------------------------------

describe("FunnelChart step ordering", () => {
  it("renders steps in order: step 1 before step 2 before step 3", () => {
    const html = renderChart();
    const pos1 = html.indexOf("Page Viewed");
    const pos2 = html.indexOf("Signup Started");
    const pos3 = html.indexOf("Signup Completed");
    expect(pos1).toBeGreaterThanOrEqual(0);
    expect(pos2).toBeGreaterThanOrEqual(0);
    expect(pos3).toBeGreaterThanOrEqual(0);
    expect(pos1).toBeLessThan(pos2);
    expect(pos2).toBeLessThan(pos3);
  });
});

// ---------------------------------------------------------------------------
// 7. Empty / no-data state
// ---------------------------------------------------------------------------

describe("FunnelChart empty state", () => {
  it("renders without throwing when steps array is empty", () => {
    expect(() => renderChart([], 0)).not.toThrow();
  });

  it("does not render sample step names when steps array is empty", () => {
    const html = renderChart([], 0);
    expect(html).not.toContain("Page Viewed");
    expect(html).not.toContain("Signup Started");
    expect(html).not.toContain("Signup Completed");
  });
});

// ---------------------------------------------------------------------------
// 8. Two-step funnel (minimum valid input)
// ---------------------------------------------------------------------------

describe("FunnelChart two-step funnel", () => {
  const twoSteps: FunnelStep[] = [
    {
      stepNumber: 1,
      eventName: "Purchase Started",
      count: 500,
      conversionFromPrevious: 100,
      conversionFromFirst: 100,
    },
    {
      stepNumber: 2,
      eventName: "Purchase Completed",
      count: 150,
      conversionFromPrevious: 30,
      conversionFromFirst: 30,
    },
  ];

  it("renders both step names for a two-step funnel", () => {
    const html = renderChart(twoSteps, 30);
    expect(html).toContain("Purchase Started");
    expect(html).toContain("Purchase Completed");
  });

  it("renders the single inter-step conversion rate (30%)", () => {
    const html = renderChart(twoSteps, 30);
    expect(html).toMatch(/30(\.\d+)?\s*%/);
  });
});
