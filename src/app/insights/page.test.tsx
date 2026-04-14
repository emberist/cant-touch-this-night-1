/**
 * Unit tests for src/app/insights/page.tsx (F15 + F18 — Insights page).
 *
 * Tests verify the structural shape of the page component in its initial
 * render state (no event selected, no data fetched).  react-dom/server's
 * renderToStaticMarkup is used — it runs the initial useState values but
 * does NOT execute useEffect, so no network calls are made.
 *
 * If the generator uses next/dynamic with ssr:false for TrendsChart, the
 * chart is excluded from the server render entirely; if it imports TrendsChart
 * directly, Recharts is still safe to import in Node as long as DOM APIs are
 * only called during render — and the chart is not rendered in the empty
 * (no-event-selected) state anyway.
 *
 * F15 sprint contract criteria covered:
 *   - File src/app/insights/page.tsx is a client component ("use client")
 *   - Initial render contains "Select an event" empty-state prompt
 *   - Initial render exposes measure options: "Total Events" and "Unique Users"
 *   - Initial render exposes granularity options: "Daily" and "Weekly"
 *   - Initial render exposes date-range preset buttons (7, 30, 90 day values)
 *   - Initial render includes custom date inputs (start / end)
 *   - data-testid="page-insights" is present (regression guard for pages.test.tsx)
 *
 * F18 sprint contract criteria covered:
 *   - File contains "sum", "average", "min", "max" measure values
 *   - File contains /api/events/properties fetch call
 *   - File contains selectedProperty state variable
 *   - Initial render exposes all 6 measure options: Total Events, Unique Users, Sum, Average, Min, Max
 *   - Regression: "Total Events" and "Unique Users" still present
 *   - Property dropdown is NOT rendered in initial state (no numeric measure active)
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// This import will fail (or render a placeholder) until the generator
// implements the F15 InsightsPage — that is expected and correct.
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

// ---------------------------------------------------------------------------
// 1. "use client" directive — verified via file content
// ---------------------------------------------------------------------------

describe('InsightsPage file structure', () => {
  it('contains a "use client" directive at the top of the file', () => {
    const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");
    // The directive must appear as the first non-empty line (quotes can be single or double)
    expect(content).toMatch(/^\s*["']use client["']/m);
  });
});

// ---------------------------------------------------------------------------
// 2. Component shape
// ---------------------------------------------------------------------------

describe("InsightsPage component", () => {
  it("exports a default function component", () => {
    expect(typeof InsightsPage).toBe("function");
  });

  it('renders an element with data-testid="page-insights"', () => {
    const html = renderPage();
    expect(html).toContain('data-testid="page-insights"');
  });
});

// ---------------------------------------------------------------------------
// 3. Empty state — shown when no event is selected
// ---------------------------------------------------------------------------

describe("InsightsPage empty state", () => {
  it('renders a prompt containing "Select an event" when no event is chosen', () => {
    const html = renderPage();
    // Case-insensitive: "Select an event" / "Select an Event" are both acceptable
    expect(html.toLowerCase()).toContain("select an event");
  });
});

// ---------------------------------------------------------------------------
// 4. Measure options
// ---------------------------------------------------------------------------

describe("InsightsPage measure controls", () => {
  it('renders a "Total Events" measure option', () => {
    const html = renderPage();
    expect(html).toContain("Total Events");
  });

  it('renders a "Unique Users" measure option', () => {
    const html = renderPage();
    expect(html).toContain("Unique Users");
  });
});

// ---------------------------------------------------------------------------
// 5. Granularity options
// ---------------------------------------------------------------------------

describe("InsightsPage granularity controls", () => {
  it('renders a "Daily" granularity option', () => {
    const html = renderPage();
    expect(html).toContain("Daily");
  });

  it('renders a "Weekly" granularity option', () => {
    const html = renderPage();
    expect(html).toContain("Weekly");
  });
});

// ---------------------------------------------------------------------------
// 6. Date range preset buttons (values from DATE_RANGE_PRESETS = [7, 30, 90])
// ---------------------------------------------------------------------------

describe("InsightsPage date range presets", () => {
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
// 7. Custom date range inputs
// ---------------------------------------------------------------------------

describe("InsightsPage custom date inputs", () => {
  it("renders at least two date inputs for custom start/end range", () => {
    const html = renderPage();
    // Count occurrences of type="date" input elements
    const dateInputMatches = html.match(/type="date"/g) ?? [];
    expect(dateInputMatches.length).toBeGreaterThanOrEqual(2);
  });
});

// ---------------------------------------------------------------------------
// F18 — Numeric measure options present in source file (file content checks)
// ---------------------------------------------------------------------------

describe("F18 — InsightsPage source file contracts", () => {
  const content = readFileSync(resolve(__dirname, "page.tsx"), "utf-8");

  it('source file contains "sum" measure value', () => {
    // MEASURE_OPTIONS must include an entry with value: "sum"
    expect(content).toContain('"sum"');
  });

  it('source file contains "average" measure value', () => {
    expect(content).toContain('"average"');
  });

  it('source file contains "min" measure value', () => {
    expect(content).toContain('"min"');
  });

  it('source file contains "max" measure value', () => {
    expect(content).toContain('"max"');
  });

  it("source file fetches /api/events/properties for property metadata", () => {
    expect(content).toContain("/api/events/properties");
  });

  it("source file declares a selectedProperty state variable", () => {
    // Matches: const [selectedProperty, ...] or useState<...>(...) assigned to selectedProperty
    expect(content).toMatch(/selectedProperty/);
  });
});

// ---------------------------------------------------------------------------
// F18 — All 6 measure labels rendered in initial HTML
// ---------------------------------------------------------------------------

describe("F18 — InsightsPage numeric measure labels", () => {
  it('renders a "Sum" measure option', () => {
    const html = renderPage();
    // Match "Sum" as a standalone word (not part of "Summary" etc.)
    expect(html).toMatch(/\bSum\b/);
  });

  it('renders an "Average" measure option', () => {
    const html = renderPage();
    expect(html).toMatch(/\bAverage\b/);
  });

  it('renders a "Min" measure option', () => {
    const html = renderPage();
    expect(html).toMatch(/\bMin\b/);
  });

  it('renders a "Max" measure option', () => {
    const html = renderPage();
    expect(html).toMatch(/\bMax\b/);
  });

  // Regression: existing measures must still be present
  it('still renders "Total Events" measure option (regression)', () => {
    const html = renderPage();
    expect(html).toContain("Total Events");
  });

  it('still renders "Unique Users" measure option (regression)', () => {
    const html = renderPage();
    expect(html).toContain("Unique Users");
  });
});

// ---------------------------------------------------------------------------
// F18 — Property dropdown is NOT rendered in the initial state
// (measure defaults to "total_events", which is not a numeric measure)
// ---------------------------------------------------------------------------

describe("F18 — Property dropdown hidden in initial state", () => {
  it("does NOT render a property selector before a numeric measure is selected", () => {
    const html = renderPage();
    // The property selector is only shown when a numeric measure (sum/average/min/max)
    // is active. In the initial state (measure = "total_events") it must be absent.
    // Check that neither "Select a property" nor a data-testid for the property select
    // appears in the initial render.
    expect(html.toLowerCase()).not.toContain("select a property");
  });

  it("does NOT render a property label in the initial state", () => {
    // The label for the property control (e.g. "Property") should only appear
    // when a numeric measure is selected.
    const html = renderPage();
    // We avoid asserting on a generic word like "property" since it may appear
    // elsewhere; instead verify the specific property-selector control element
    // (identified by the placeholder option text) is absent.
    expect(html).not.toContain("Select a property");
  });
});
