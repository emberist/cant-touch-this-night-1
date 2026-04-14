/**
 * Unit tests for src/app/funnels/page.tsx (F23 — Funnels page).
 *
 * Tests verify the structural shape of the page component in its initial
 * render state (no steps selected, no analysis run).
 * react-dom/server's renderToStaticMarkup runs initial useState values
 * but does NOT execute useEffect, so no network calls are made.
 *
 * F23 sprint contract criteria covered:
 *   - File src/app/funnels/page.tsx contains "use client" directive
 *   - File imports from @/lib/types/api (FunnelRequest / FunnelResponse)
 *   - File imports from @/lib/constants (FUNNEL_MIN_STEPS or FUNNEL_MAX_STEPS)
 *   - File references FunnelChart component
 *   - Initial render contains data-testid="page-funnels"
 *   - Initial render contains "Analyze" (the analyze button)
 *   - Initial render contains "Add Step" (the add step button)
 *   - Initial render exposes date-range preset buttons (7, 30, 90 day values)
 *   - Initial render includes at least two date inputs for custom start/end range
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// This import will fail (or render a placeholder) until the generator
// implements the F23 FunnelsPage — that is expected and correct.
import FunnelsPage from "./page";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** Render FunnelsPage to a static HTML string (no effects, initial state). */
function renderPage(): string {
  return renderToStaticMarkup(React.createElement(FunnelsPage));
}

// ---------------------------------------------------------------------------
// 1. "use client" directive — verified via file content
// ---------------------------------------------------------------------------

describe("FunnelsPage file structure", () => {
  it('contains a "use client" directive at the top of the file', () => {
    const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");
    // The directive must appear as the first non-empty line (single or double quotes)
    expect(content).toMatch(/^\s*["']use client["']/m);
  });

  it("imports from @/lib/types/api", () => {
    const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");
    expect(content).toContain("@/lib/types/api");
  });

  it("imports FunnelRequest or FunnelResponse from @/lib/types/api", () => {
    const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");
    expect(content).toMatch(/FunnelRequest|FunnelResponse/);
  });

  it("imports from @/lib/constants", () => {
    const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");
    expect(content).toContain("@/lib/constants");
  });

  it("uses FUNNEL_MIN_STEPS or FUNNEL_MAX_STEPS from constants", () => {
    const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");
    expect(content).toMatch(/FUNNEL_MIN_STEPS|FUNNEL_MAX_STEPS/);
  });

  it("references the FunnelChart component", () => {
    const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");
    expect(content).toContain("FunnelChart");
  });
});

// ---------------------------------------------------------------------------
// 2. Component shape
// ---------------------------------------------------------------------------

describe("FunnelsPage component", () => {
  it("exports a default function component", () => {
    expect(typeof FunnelsPage).toBe("function");
  });

  it('renders an element with data-testid="page-funnels"', () => {
    const html = renderPage();
    expect(html).toContain('data-testid="page-funnels"');
  });
});

// ---------------------------------------------------------------------------
// 3. Step builder controls
// ---------------------------------------------------------------------------

describe("FunnelsPage step builder", () => {
  it('renders an "Add Step" button in the initial state', () => {
    const html = renderPage();
    expect(html).toContain("Add Step");
  });
});

// ---------------------------------------------------------------------------
// 4. Analyze button
// ---------------------------------------------------------------------------

describe("FunnelsPage analyze button", () => {
  it('renders an "Analyze" button in the initial state', () => {
    const html = renderPage();
    expect(html).toContain("Analyze");
  });
});

// ---------------------------------------------------------------------------
// 5. Date range preset buttons (values from DATE_RANGE_PRESETS = [7, 30, 90])
// ---------------------------------------------------------------------------

describe("FunnelsPage date range presets", () => {
  it("renders a 7-day preset button", () => {
    const html = renderPage();
    // Accepts "7d", "Last 7 days", "7 days", "7 day", etc.
    expect(html).toMatch(/\b7\s*d(ay)?/i);
  });

  it("renders a 30-day preset button", () => {
    const html = renderPage();
    expect(html).toMatch(/\b30\s*d(ay)?/i);
  });

  it("renders a 90-day preset button", () => {
    const html = renderPage();
    expect(html).toMatch(/\b90\s*d(ay)?/i);
  });
});

// ---------------------------------------------------------------------------
// 6. Custom date range inputs
// ---------------------------------------------------------------------------

describe("FunnelsPage custom date inputs", () => {
  it("renders at least two date inputs for custom start/end range", () => {
    const html = renderPage();
    const dateInputMatches = html.match(/type="date"/g) ?? [];
    expect(dateInputMatches.length).toBeGreaterThanOrEqual(2);
  });
});

// ---------------------------------------------------------------------------
// 7. Initial state — FunnelChart result area should NOT be visible yet
// ---------------------------------------------------------------------------

describe("FunnelsPage initial empty state", () => {
  it("does not render funnel result data before Analyze is clicked", () => {
    const html = renderPage();
    // conversionFromFirst / conversionFromPrevious data only appears after an API
    // call resolves. In the initial (no-result) state the results panel is absent.
    // We verify by checking that no step-count-specific result markup appears.
    // "Overall" is the label rendered by FunnelChart on the result — absent initially.
    expect(html.toLowerCase()).not.toContain("overall conversion");
  });
});
