/**
 * Unit tests for src/components/ui/control-label.tsx (F28).
 *
 * Verifies the shared ControlLabel component:
 *  - exports a callable default component
 *  - renders its children as text content
 *  - source uses uppercase and tracking-wide typography classes (label hierarchy)
 *  - source uses a small font-size class (text-xs or similar)
 *
 * These tests will fail (module not found) until the generator creates
 * src/components/ui/control-label.tsx — that is expected and correct.
 *
 * F28 sprint contract criteria covered:
 *   - File src/components/ui/control-label.tsx exists and exports a ControlLabel component
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// Will fail with "Cannot find module" until the generator creates this file.
import ControlLabel from "./control-label";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const sourceCode = readFileSync(
  resolve(__dirname, "control-label.tsx"),
  "utf-8",
);

// ---------------------------------------------------------------------------
// 1. Module contract
// ---------------------------------------------------------------------------

describe("ControlLabel module", () => {
  it("exports a default function component", () => {
    expect(typeof ControlLabel).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 2. Children rendering
// ---------------------------------------------------------------------------

describe("ControlLabel children rendering", () => {
  it("renders the children text content", () => {
    const html = renderToStaticMarkup(
      React.createElement(ControlLabel, null, "Event Name"),
    );
    expect(html).toContain("Event Name");
  });

  it("renders a different children string correctly", () => {
    const html = renderToStaticMarkup(
      React.createElement(ControlLabel, null, "Date Range"),
    );
    expect(html).toContain("Date Range");
  });

  it("does not throw when rendered with children", () => {
    expect(() =>
      renderToStaticMarkup(
        React.createElement(ControlLabel, null, "Measure"),
      ),
    ).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// 3. Source — typography hierarchy (label styling)
// ---------------------------------------------------------------------------

describe("ControlLabel source — typography", () => {
  it("source applies uppercase styling (label hierarchy)", () => {
    expect(sourceCode).toContain("uppercase");
  });

  it("source applies tracking-wide for letter spacing", () => {
    expect(sourceCode).toContain("tracking-wide");
  });

  it("source applies a small font-size class", () => {
    // text-xs is the expected size for a control label
    expect(sourceCode).toMatch(/text-xs/);
  });

  it("source applies a font-weight class for emphasis", () => {
    // Should use font-semibold or font-bold
    expect(sourceCode).toMatch(/font-semibold|font-bold/);
  });
});
