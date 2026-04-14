/**
 * Unit tests for src/components/ui/error-banner.tsx (F27).
 *
 * Verifies the shared ErrorBanner component:
 *  - exports a callable default component
 *  - renders the error message string
 *  - renders a "Retry" button ONLY when onRetry is provided
 *  - does NOT render a "Retry" button when onRetry is omitted
 *  - renders without crashing when only message is supplied
 *
 * These tests will fail (module not found) until the generator creates
 * src/components/ui/error-banner.tsx — that is expected and correct.
 *
 * Test runner: pnpm vitest run src/components/ui/error-banner.test.tsx
 *
 * F27 sprint contract criteria covered:
 *   - File src/components/ui/error-banner.tsx exists and exports a default component
 *   - API errors are displayed as user-friendly messages (not raw dumps)
 *   - Error states include a retry option where applicable (onRetry present)
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// Will fail with "Cannot find module" until the generator creates this file.
import ErrorBanner from "./error-banner";

// ---------------------------------------------------------------------------
// 1. Module contract
// ---------------------------------------------------------------------------

describe("ErrorBanner module", () => {
  it("exports a default function component", () => {
    expect(typeof ErrorBanner).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 2. Error message rendering
// ---------------------------------------------------------------------------

describe("ErrorBanner message prop", () => {
  it("renders the error message string", () => {
    const html = renderToStaticMarkup(
      React.createElement(ErrorBanner, {
        message: "Failed to load events.",
      }),
    );
    expect(html).toContain("Failed to load events.");
  });

  it("renders a different error message correctly", () => {
    const html = renderToStaticMarkup(
      React.createElement(ErrorBanner, {
        message: "Something went wrong. Please try again.",
      }),
    );
    expect(html).toContain("Something went wrong. Please try again.");
  });
});

// ---------------------------------------------------------------------------
// 3. Retry button — present when onRetry is provided
// ---------------------------------------------------------------------------

describe("ErrorBanner with onRetry callback", () => {
  it('renders a "Retry" button when onRetry is provided', () => {
    const html = renderToStaticMarkup(
      React.createElement(ErrorBanner, {
        message: "Failed to fetch.",
        onRetry: () => {},
      }),
    );
    expect(html).toContain("Retry");
    expect(html).toContain("<button");
  });
});

// ---------------------------------------------------------------------------
// 4. Retry button — absent when onRetry is NOT provided
// ---------------------------------------------------------------------------

describe("ErrorBanner without onRetry callback", () => {
  it('does NOT render a "Retry" button when onRetry is omitted', () => {
    const html = renderToStaticMarkup(
      React.createElement(ErrorBanner, {
        message: "An error occurred.",
      }),
    );
    expect(html).not.toContain("Retry");
  });
});

// ---------------------------------------------------------------------------
// 5. Renders without crashing when only message is supplied
// ---------------------------------------------------------------------------

describe("ErrorBanner minimal props", () => {
  it("does not throw when only the message prop is provided", () => {
    expect(() =>
      renderToStaticMarkup(
        React.createElement(ErrorBanner, { message: "Error" }),
      ),
    ).not.toThrow();
  });
});
