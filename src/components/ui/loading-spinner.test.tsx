/**
 * Unit tests for src/components/ui/loading-spinner.tsx (F27).
 *
 * Verifies the shared LoadingSpinner component:
 *  - exports a callable default component
 *  - renders a visual spinner element (CSS animation class)
 *  - shows a sensible default label when no label prop is supplied
 *  - shows the custom label when one is supplied
 *
 * These tests will fail (module not found) until the generator creates
 * src/components/ui/loading-spinner.tsx — that is expected and correct.
 *
 * Test runner: pnpm vitest run src/components/ui/loading-spinner.test.tsx
 *
 * F27 sprint contract criteria covered:
 *   - File src/components/ui/loading-spinner.tsx exists and exports a default component
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// Will fail with "Cannot find module" until the generator creates this file.
import LoadingSpinner from "./loading-spinner";

// ---------------------------------------------------------------------------
// 1. Module contract
// ---------------------------------------------------------------------------

describe("LoadingSpinner module", () => {
  it("exports a default function component", () => {
    expect(typeof LoadingSpinner).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 2. Visual spinner element
// ---------------------------------------------------------------------------

describe("LoadingSpinner visual element", () => {
  it("renders an element with the animate-spin class", () => {
    const html = renderToStaticMarkup(React.createElement(LoadingSpinner));
    expect(html).toContain("animate-spin");
  });
});

// ---------------------------------------------------------------------------
// 3. Default label (no prop supplied)
// ---------------------------------------------------------------------------

describe("LoadingSpinner default label", () => {
  it('renders text containing "loading" when no label prop is supplied', () => {
    const html = renderToStaticMarkup(React.createElement(LoadingSpinner));
    expect(html.toLowerCase()).toContain("loading");
  });
});

// ---------------------------------------------------------------------------
// 4. Custom label prop
// ---------------------------------------------------------------------------

describe("LoadingSpinner label prop", () => {
  it("renders the custom label text when a label prop is provided", () => {
    const html = renderToStaticMarkup(
      React.createElement(LoadingSpinner, { label: "Fetching data…" }),
    );
    expect(html).toContain("Fetching data…");
  });

  it("renders a different custom label correctly", () => {
    const html = renderToStaticMarkup(
      React.createElement(LoadingSpinner, { label: "Processing…" }),
    );
    expect(html).toContain("Processing…");
  });
});
