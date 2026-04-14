/**
 * Unit tests for src/app/error.tsx (F27 — root Next.js error boundary).
 *
 * Next.js requires error boundary files to:
 *  - carry a "use client" directive (RSC render errors are caught client-side)
 *  - export a default function component
 *  - accept `error: Error` and `reset: () => void` props
 *
 * These tests additionally verify:
 *  - the component renders non-empty output (no blank page)
 *  - the component does NOT expose raw error details (no stack trace in HTML)
 *
 * These tests will fail (module not found) until the generator creates
 * src/app/error.tsx — that is expected and correct.
 *
 * Test runner: pnpm vitest run src/app/error.test.tsx
 *
 * F27 sprint contract criteria covered:
 *   - File src/app/error.tsx exists and exports a default component
 *   - No blank pages exist in any state
 *   - API errors are displayed as user-friendly messages (not raw dumps)
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// Will fail with "Cannot find module" until the generator creates this file.
import GlobalError from "./error";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ---------------------------------------------------------------------------
// 1. "use client" directive — required by Next.js for error.tsx
// ---------------------------------------------------------------------------

describe("GlobalError file structure", () => {
  it('contains a "use client" directive (required by Next.js error boundaries)', () => {
    const content = readFileSync(resolve(__dirname, "error.tsx"), "utf-8");
    // The directive must appear as the first non-empty line (single or double quotes)
    expect(content).toMatch(/^\s*["']use client["']/m);
  });
});

// ---------------------------------------------------------------------------
// 2. Module contract
// ---------------------------------------------------------------------------

describe("GlobalError module", () => {
  it("exports a default function component", () => {
    expect(typeof GlobalError).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 3. Component rendering — non-blank, user-friendly
// ---------------------------------------------------------------------------

describe("GlobalError rendering", () => {
  const error = new Error("database connection failed");
  const reset = () => {};

  it("renders non-empty HTML (no blank page)", () => {
    const html = renderToStaticMarkup(
      React.createElement(GlobalError, { error, reset }),
    );
    expect(html.trim().length).toBeGreaterThan(0);
  });

  it("does not expose the raw error message in the HTML output", () => {
    const html = renderToStaticMarkup(
      React.createElement(GlobalError, { error, reset }),
    );
    // Raw "Error: database connection failed" must not appear verbatim
    expect(html).not.toContain("database connection failed");
  });

  it("does not expose a stack trace in the HTML output", () => {
    const html = renderToStaticMarkup(
      React.createElement(GlobalError, { error, reset }),
    );
    // Stack traces contain "at " followed by a function name and location
    expect(html).not.toMatch(/\bat\s+\w/);
  });
});
