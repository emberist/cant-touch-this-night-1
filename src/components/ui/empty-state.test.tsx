/**
 * Unit tests for src/components/ui/empty-state.tsx (F27).
 *
 * Verifies the shared EmptyState component:
 *  - exports a callable default component
 *  - renders the required title prop
 *  - renders the optional description prop when provided
 *  - renders the optional action ReactNode when provided
 *  - renders without crashing when only title is supplied
 *
 * These tests will fail (module not found) until the generator creates
 * src/components/ui/empty-state.tsx — that is expected and correct.
 *
 * Test runner: pnpm vitest run src/components/ui/empty-state.test.tsx
 *
 * F27 sprint contract criteria covered:
 *   - File src/components/ui/empty-state.tsx exists and exports a default component
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// Will fail with "Cannot find module" until the generator creates this file.
import EmptyState from "./empty-state";

// ---------------------------------------------------------------------------
// 1. Module contract
// ---------------------------------------------------------------------------

describe("EmptyState module", () => {
  it("exports a default function component", () => {
    expect(typeof EmptyState).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 2. Required title prop
// ---------------------------------------------------------------------------

describe("EmptyState title prop", () => {
  it("renders the required title string", () => {
    const html = renderToStaticMarkup(
      React.createElement(EmptyState, { title: "No events found" }),
    );
    expect(html).toContain("No events found");
  });

  it("renders a different title string correctly", () => {
    const html = renderToStaticMarkup(
      React.createElement(EmptyState, { title: "Select an event to begin" }),
    );
    expect(html).toContain("Select an event to begin");
  });
});

// ---------------------------------------------------------------------------
// 3. Optional description prop
// ---------------------------------------------------------------------------

describe("EmptyState description prop", () => {
  it("renders the description text when provided", () => {
    const html = renderToStaticMarkup(
      React.createElement(EmptyState, {
        title: "No results",
        description: "Try adjusting your filters.",
      }),
    );
    expect(html).toContain("Try adjusting your filters.");
  });
});

// ---------------------------------------------------------------------------
// 4. Optional action ReactNode
// ---------------------------------------------------------------------------

describe("EmptyState action prop", () => {
  it("renders the action node when provided", () => {
    const action = React.createElement(
      "button",
      { type: "button" },
      "Retry now",
    );
    const html = renderToStaticMarkup(
      React.createElement(EmptyState, { title: "Error loading data", action }),
    );
    expect(html).toContain("Retry now");
    expect(html).toContain("<button");
  });
});

// ---------------------------------------------------------------------------
// 5. Renders without crashing when only title is supplied
// ---------------------------------------------------------------------------

describe("EmptyState minimal props", () => {
  it("does not throw when only the title prop is provided", () => {
    expect(() =>
      renderToStaticMarkup(
        React.createElement(EmptyState, { title: "Nothing here yet" }),
      ),
    ).not.toThrow();
  });
});
