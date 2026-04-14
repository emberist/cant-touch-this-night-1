/**
 * F31 — MultiAutocompleteDropdown component source analysis tests (Vitest).
 *
 * The test environment is Node — React components cannot be rendered here.
 * All assertions use readFileSync on the source file to verify structure,
 * props, and behaviour contracts without executing React rendering.
 *
 * These tests will fail (or skip on missing file) until the generator creates
 * `src/components/ui/multi-autocomplete-dropdown.tsx` — that is expected and
 * correct for a TDD workflow.
 *
 * Test runner:
 *   pnpm vitest run tests/unit/f31-multi-dropdown.test.ts
 *   pnpm vitest run                   (all Vitest tests)
 *
 * Sprint contract criteria covered:
 *   - File src/components/ui/multi-autocomplete-dropdown.tsx exists
 *   - File exports MultiAutocompleteDropdown (default or named)
 *   - Component accepts a `values` prop (string array — multi-select)
 *   - Component accepts an `onChange` prop that receives string[]
 *   - Component accepts a `max` prop (upper limit on selected items)
 *   - Component accepts an `options` prop (AutocompleteOption[])
 *   - Component accepts a `placeholder` prop
 *   - data-testid="multi-event-selector" is present in the JSX
 *   - Component renders chips/tags for selected values (chip removal UI)
 *   - Keyboard navigation: ArrowDown, ArrowUp, Enter, Escape are handled
 *   - Backspace on empty input removes last chip (keyboard UX)
 *   - When values.length >= max, input is hidden or a "max reached" hint shown
 *   - Component reuses AutocompleteOption from autocomplete-dropdown
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** Resolve a path relative to the project root (tests/unit/ is 2 dirs deep). */
function fromRoot(relativePath: string): string {
  return resolve(__dirname, "../../", relativePath);
}

const COMPONENT_PATH = "src/components/ui/multi-autocomplete-dropdown.tsx";

function read(): string {
  return readFileSync(fromRoot(COMPONENT_PATH), "utf-8");
}

// ---------------------------------------------------------------------------
// File existence
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — file existence", () => {
  it("src/components/ui/multi-autocomplete-dropdown.tsx exists on disk", () => {
    expect(existsSync(fromRoot(COMPONENT_PATH))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — export", () => {
  it("contains export default (React component default export)", () => {
    const source = read();
    expect(source).toMatch(/export default/);
  });

  it("references MultiAutocompleteDropdown by name", () => {
    const source = read();
    expect(source).toContain("MultiAutocompleteDropdown");
  });
});

// ---------------------------------------------------------------------------
// Props interface — multi-select contract
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — props", () => {
  it("accepts a 'values' prop (string array, not a single string)", () => {
    const source = read();
    // The prop must be named `values` (plural) — distinguishes it from the
    // single-select AutocompleteDropdown which uses `value` (singular).
    expect(source).toMatch(/\bvalues\b/);
  });

  it("onChange callback receives string[] (array of selected values)", () => {
    const source = read();
    // The onChange signature should reference string[] or values: string[]
    expect(source).toMatch(/string\[\]/);
  });

  it("accepts a 'max' prop (upper limit on number of selections)", () => {
    const source = read();
    expect(source).toMatch(/\bmax\b/);
  });

  it("accepts an 'options' prop typed as AutocompleteOption[]", () => {
    const source = read();
    // Must reference AutocompleteOption (reused from the existing component)
    expect(source).toContain("AutocompleteOption");
  });

  it("accepts a 'placeholder' prop", () => {
    const source = read();
    expect(source).toContain("placeholder");
  });
});

// ---------------------------------------------------------------------------
// data-testid
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — data-testid", () => {
  it('contains data-testid="multi-event-selector" on the container element', () => {
    const source = read();
    expect(source).toContain('data-testid="multi-event-selector"');
  });
});

// ---------------------------------------------------------------------------
// Chip/tag UI for selected items
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — chip/tag removal UI", () => {
  it("renders removable chips for selected values (chip or tag pattern in JSX)", () => {
    const source = read();
    // Expect some form of chip/tag rendering with click-to-remove — the
    // implementation might use className containing 'chip', 'tag', 'badge',
    // or an aria-label like 'remove'. We look for the remove-value wiring.
    const hasChipPattern =
      /chip|tag|badge|remove|×|✕|aria-label.*remove/i.test(source);
    expect(hasChipPattern).toBe(true);
  });

  it("maps over values to render each chip (iteration over selected values)", () => {
    const source = read();
    // Chip rendering requires iterating over the `values` array
    expect(source).toMatch(/values\.map|values\.\s*map/);
  });
});

// ---------------------------------------------------------------------------
// Keyboard navigation
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — keyboard navigation", () => {
  it("handles ArrowDown key", () => {
    const source = read();
    expect(source).toContain("ArrowDown");
  });

  it("handles ArrowUp key", () => {
    const source = read();
    expect(source).toContain("ArrowUp");
  });

  it("handles Enter key to select the highlighted option", () => {
    const source = read();
    expect(source).toContain("Enter");
  });

  it("handles Escape key to close the dropdown", () => {
    const source = read();
    expect(source).toContain("Escape");
  });

  it("handles Backspace to remove the last chip on empty input", () => {
    const source = read();
    expect(source).toContain("Backspace");
  });
});

// ---------------------------------------------------------------------------
// Max-reached behaviour
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — max-reached behaviour", () => {
  it("references max in a conditional (hides input or shows hint when max reached)", () => {
    const source = read();
    // The component must check values.length against max to suppress or hint
    expect(source).toMatch(/values\.length\s*>=?\s*max|max\s*&&|max reached/i);
  });
});

// ---------------------------------------------------------------------------
// Reuse of existing AutocompleteOption type
// ---------------------------------------------------------------------------

describe("MultiAutocompleteDropdown — reuse of AutocompleteOption", () => {
  it("imports AutocompleteOption from autocomplete-dropdown (shared type)", () => {
    const source = read();
    expect(source).toMatch(/autocomplete-dropdown/);
    expect(source).toContain("AutocompleteOption");
  });
});
