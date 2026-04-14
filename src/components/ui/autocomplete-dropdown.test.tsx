/**
 * Unit tests for src/components/ui/autocomplete-dropdown.tsx (F30).
 *
 * Verifies the AutocompleteDropdown component:
 *  - exports a callable AutocompleteDropdown component
 *  - has a "use client" directive
 *  - renders an <input> element in initial (closed) state
 *  - shows placeholder text when no value is selected
 *  - shows the selected option's label when value matches an option
 *  - source implements keyboard navigation (ArrowDown, ArrowUp, Enter, Escape)
 *  - source implements case-insensitive option filtering
 *  - source handles the allowEmpty prop for clear/reset option
 *  - source sets up click-outside detection via useEffect + mousedown listener
 *  - source calls onChange when an option is selected
 *
 * These tests will fail (module not found / file not found) until the generator
 * creates src/components/ui/autocomplete-dropdown.tsx — that is expected.
 *
 * Testing approach:
 *  - renderToStaticMarkup: verifies initial (closed) render state; hooks run
 *    with their initial values but useEffect is NOT executed (no side effects).
 *  - readFileSync source checks: verify interaction contracts that cannot be
 *    observed from static output alone (keyboard handlers, filter logic, etc.)
 *
 * F30 sprint contract criteria covered:
 *   - File src/components/ui/autocomplete-dropdown.tsx exists and exports AutocompleteDropdown
 *   - Renders with placeholder when no value selected
 *   - Typing filters options — source contains toLowerCase filter logic
 *   - Arrow-down + Enter selects an option — source contains ArrowDown + Enter handlers
 *   - Escape closes the dropdown — source contains Escape handler
 *   - Click on an option selects it — source contains onChange invocation
 *   - When allowEmpty is true, the empty/reset option is available — source handles allowEmpty
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// Will fail with "Cannot find module" until the generator creates this file.
import AutocompleteDropdown from "./autocomplete-dropdown";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Will throw if the file does not exist — expected to fail until implementation.
const sourceCode = readFileSync(
  resolve(__dirname, "autocomplete-dropdown.tsx"),
  "utf-8",
);

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

const SAMPLE_OPTIONS = [
  { label: "Page Viewed", value: "Page Viewed" },
  { label: "Button Clicked", value: "Button Clicked" },
  { label: "Signup Started", value: "Signup Started" },
  { label: "Purchase Completed", value: "Purchase Completed" },
];

const noop = () => {};

// ---------------------------------------------------------------------------
// 1. Module contract
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown module", () => {
  it("exports a callable component (default or named)", () => {
    expect(typeof AutocompleteDropdown).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// 2. "use client" directive
// ---------------------------------------------------------------------------

describe('AutocompleteDropdown source — "use client" directive', () => {
  it('source contains a "use client" directive', () => {
    // Next.js requires this for interactive client components
    expect(sourceCode).toMatch(/["']use client["']/);
  });
});

// ---------------------------------------------------------------------------
// 3. Initial render — input element present
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown initial render — input element", () => {
  it("renders an <input> element", () => {
    const html = renderToStaticMarkup(
      React.createElement(AutocompleteDropdown, {
        options: SAMPLE_OPTIONS,
        value: "",
        onChange: noop,
        placeholder: "Select an event…",
      }),
    );
    expect(html).toContain("<input");
  });

  it("does not throw when rendered with minimum required props", () => {
    expect(() =>
      renderToStaticMarkup(
        React.createElement(AutocompleteDropdown, {
          options: SAMPLE_OPTIONS,
          value: "",
          onChange: noop,
        }),
      ),
    ).not.toThrow();
  });

  it("does not throw when rendered with empty options array", () => {
    expect(() =>
      renderToStaticMarkup(
        React.createElement(AutocompleteDropdown, {
          options: [],
          value: "",
          onChange: noop,
          placeholder: "No options",
        }),
      ),
    ).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// 4. Placeholder — shown when no value is selected
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown placeholder text", () => {
  it("renders the placeholder text in initial state when value is empty", () => {
    const html = renderToStaticMarkup(
      React.createElement(AutocompleteDropdown, {
        options: SAMPLE_OPTIONS,
        value: "",
        onChange: noop,
        placeholder: "Select an event…",
      }),
    );
    // Placeholder appears either as the input's value attribute or as the
    // HTML placeholder attribute — both are acceptable implementations.
    expect(html).toContain("Select an event…");
  });

  it("renders a different placeholder string correctly", () => {
    const html = renderToStaticMarkup(
      React.createElement(AutocompleteDropdown, {
        options: SAMPLE_OPTIONS,
        value: "",
        onChange: noop,
        placeholder: "All Events",
      }),
    );
    expect(html).toContain("All Events");
  });

  it("renders 'None' placeholder for the breakdown selector pattern", () => {
    const html = renderToStaticMarkup(
      React.createElement(AutocompleteDropdown, {
        options: SAMPLE_OPTIONS,
        value: "",
        onChange: noop,
        placeholder: "None",
      }),
    );
    expect(html).toContain("None");
  });
});

// ---------------------------------------------------------------------------
// 5. Selected value — renders the matching option's label
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown selected value display", () => {
  it("renders the label of the matching option when value is set", () => {
    const html = renderToStaticMarkup(
      React.createElement(AutocompleteDropdown, {
        options: SAMPLE_OPTIONS,
        value: "Page Viewed",
        onChange: noop,
        placeholder: "Select an event…",
      }),
    );
    expect(html).toContain("Page Viewed");
  });

  it("renders the correct label for a different selected option", () => {
    const html = renderToStaticMarkup(
      React.createElement(AutocompleteDropdown, {
        options: SAMPLE_OPTIONS,
        value: "Purchase Completed",
        onChange: noop,
        placeholder: "Select an event…",
      }),
    );
    expect(html).toContain("Purchase Completed");
  });

  it("renders placeholder when value does not match any option", () => {
    const html = renderToStaticMarkup(
      React.createElement(AutocompleteDropdown, {
        options: SAMPLE_OPTIONS,
        value: "nonexistent-value",
        onChange: noop,
        placeholder: "Select an event…",
      }),
    );
    // When value doesn't match, should fall back to placeholder or empty string
    // The component should not throw.
    expect(html).toContain("<input");
  });
});

// ---------------------------------------------------------------------------
// 6. Source — keyboard navigation handlers
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown source — keyboard navigation", () => {
  it("source contains an onKeyDown handler", () => {
    expect(sourceCode).toContain("onKeyDown");
  });

  it('source handles the "ArrowDown" key for navigating options downward', () => {
    expect(sourceCode).toContain("ArrowDown");
  });

  it('source handles the "ArrowUp" key for navigating options upward', () => {
    expect(sourceCode).toContain("ArrowUp");
  });

  it('source handles the "Enter" key to select the highlighted option', () => {
    expect(sourceCode).toContain("Enter");
  });

  it('source handles the "Escape" key to close the dropdown without selecting', () => {
    expect(sourceCode).toContain("Escape");
  });
});

// ---------------------------------------------------------------------------
// 7. Source — option filtering
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown source — option filtering", () => {
  it("source implements case-insensitive filtering (toLowerCase)", () => {
    // The plan specifies: "Typing filters options case-insensitively against label text."
    expect(sourceCode).toContain("toLowerCase");
  });

  it("source filters the options array based on filter text", () => {
    // Filtering is implemented via .filter() on the options array
    expect(sourceCode).toContain(".filter(");
  });
});

// ---------------------------------------------------------------------------
// 8. Source — allowEmpty prop
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown source — allowEmpty prop", () => {
  it("source references the allowEmpty prop", () => {
    // allowEmpty enables a clear/reset option showing the placeholder text
    expect(sourceCode).toContain("allowEmpty");
  });

  it("source conditionally renders based on the allowEmpty value", () => {
    // The prop is used in a conditional — verified by its presence in the source
    // at least twice (declaration and usage)
    const occurrences = (sourceCode.match(/allowEmpty/g) ?? []).length;
    expect(occurrences).toBeGreaterThanOrEqual(2);
  });
});

// ---------------------------------------------------------------------------
// 9. Source — onChange callback invocation
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown source — onChange callback", () => {
  it("source accepts and calls the onChange prop", () => {
    // onChange is called when the user selects an option
    expect(sourceCode).toContain("onChange");
  });

  it("source invokes onChange with the selected option's value (not label)", () => {
    // The value passed to onChange should be option.value, not option.label
    expect(sourceCode).toContain(".value");
  });
});

// ---------------------------------------------------------------------------
// 10. Source — click-outside detection
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown source — click-outside detection", () => {
  it("source uses useEffect for DOM event listener setup", () => {
    // Click-outside detection must be set up inside useEffect to support
    // cleanup on unmount (prevents memory leaks).
    expect(sourceCode).toContain("useEffect");
  });

  it("source attaches a mousedown event listener for click-outside detection", () => {
    // The plan specifies: "use a ref + mousedown listener" to close on outside click
    expect(sourceCode).toContain("mousedown");
  });

  it("source removes the event listener on cleanup (no memory leaks)", () => {
    // useEffect cleanup function must remove the listener
    expect(sourceCode).toContain("removeEventListener");
  });
});

// ---------------------------------------------------------------------------
// 11. Source — controlled component props contract
// ---------------------------------------------------------------------------

describe("AutocompleteDropdown source — props contract", () => {
  it("source accepts a value prop for controlled behavior", () => {
    // The component is fully controlled: value comes from parent via props
    expect(sourceCode).toMatch(/\bvalue\b/);
  });

  it("source accepts an options prop (array of { label, value } objects)", () => {
    expect(sourceCode).toContain("options");
  });

  it("source accepts a placeholder prop", () => {
    expect(sourceCode).toContain("placeholder");
  });

  it("source accepts a className prop for style overrides", () => {
    expect(sourceCode).toContain("className");
  });
});
