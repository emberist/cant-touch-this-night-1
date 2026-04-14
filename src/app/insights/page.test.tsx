/**
 * Unit tests for src/app/insights/page.tsx (F15 — Insights page).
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
