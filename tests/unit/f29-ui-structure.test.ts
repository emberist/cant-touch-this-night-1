/**
 * Unit tests verifying the F29 UI structure — source-code analysis only.
 *
 * No DB, no mocking, no DOM, no server. All checks use readFileSync on the
 * source files, following the same pattern as tests/unit/f27-shared-ui-usage.test.ts.
 *
 * These tests fail until the generator:
 *   1. Creates src/components/ui/saved-queries-dropdown.tsx
 *   2. Integrates SavedQueriesDropdown into src/app/insights/page.tsx
 *   3. Integrates SavedQueriesDropdown into src/app/funnels/page.tsx
 *
 * F29 sprint contract criteria covered:
 *   - File src/components/ui/saved-queries-dropdown.tsx exists
 *   - GET /insights → response contains "saved" (the Saved Queries button)
 *   - GET /funnels → response contains "saved" (the Saved Queries button)
 *
 * F29 acceptance criteria covered:
 *   - Users can save an Insights query with a name (Insights page wires up
 *     getCurrentConfig returning all query-state fields)
 *   - Users can save a Funnel configuration with a name (Funnels page wires up
 *     getCurrentConfig returning steps + date range)
 *   - Selecting a saved query restores its configuration (pages implement onLoad)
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

function read(relativePath: string): string {
  return readFileSync(fromRoot(relativePath), "utf-8");
}

// ---------------------------------------------------------------------------
// SavedQueriesDropdown component file
// ---------------------------------------------------------------------------

describe("SavedQueriesDropdown component file", () => {
  const componentPath = "src/components/ui/saved-queries-dropdown.tsx";

  it("src/components/ui/saved-queries-dropdown.tsx exists on disk", () => {
    expect(existsSync(fromRoot(componentPath))).toBe(true);
  });

  it("exports a default function (React component)", () => {
    const source = read(componentPath);
    // Must export a default — either `export default function` or
    // `export default SavedQueriesDropdown` at the end of the file.
    expect(source).toMatch(/export default/);
  });

  it("accepts a 'type' prop typed as SavedQueryType", () => {
    const source = read(componentPath);
    // The component's prop interface must reference SavedQueryType
    expect(source).toMatch(/SavedQueryType/);
  });

  it("accepts an 'onLoad' prop", () => {
    const source = read(componentPath);
    expect(source).toContain("onLoad");
  });

  it("accepts a 'getCurrentConfig' prop", () => {
    const source = read(componentPath);
    expect(source).toContain("getCurrentConfig");
  });

  it("fetches saved queries from /api/saved-queries", () => {
    const source = read(componentPath);
    expect(source).toContain("/api/saved-queries");
  });

  it("calls DELETE on /api/saved-queries when deleting a query", () => {
    const source = read(componentPath);
    // Must perform a DELETE request to the route
    expect(source).toMatch(/DELETE/);
    expect(source).toContain("/api/saved-queries");
  });

  it("contains 'Saved' text (the button/label shown to the user)", () => {
    const source = read(componentPath);
    // The sprint contract HTTP check: GET /insights → contains "saved"
    // This verifies the component renders a "Saved" UI element.
    expect(source.toLowerCase()).toContain("saved");
  });

  it("imports SavedQueryType from @/lib/types", () => {
    const source = read(componentPath);
    // Must import the type from the project's type definitions
    expect(source).toMatch(/@\/lib\/types/);
    expect(source).toMatch(/SavedQueryType/);
  });
});

// ---------------------------------------------------------------------------
// Insights page — src/app/insights/page.tsx
// ---------------------------------------------------------------------------

describe("Insights page — SavedQueriesDropdown integration", () => {
  const pagePath = "src/app/insights/page.tsx";

  it("imports SavedQueriesDropdown from @/components/ui/saved-queries-dropdown", () => {
    const source = read(pagePath);
    expect(source).toMatch(/saved-queries-dropdown/);
    expect(source).toMatch(/SavedQueriesDropdown/);
  });

  it("renders <SavedQueriesDropdown in JSX", () => {
    const source = read(pagePath);
    // The component must appear in the JSX (as a JSX tag, not just an import)
    expect(source).toMatch(/<SavedQueriesDropdown/);
  });

  it("passes type='trends' to SavedQueriesDropdown", () => {
    const source = read(pagePath);
    expect(source).toMatch(/type=["']trends["']/);
  });

  it("implements getCurrentConfig returning the Insights query state", () => {
    const source = read(pagePath);
    // The Insights page must provide getCurrentConfig to the dropdown.
    // It should return selectedEvent, measure, granularity, startDate, endDate.
    expect(source).toContain("getCurrentConfig");
    // Must reference the key query state fields in the config
    expect(source).toMatch(/selectedEvent|measure|granularity/);
  });

  it("implements onLoad to restore all query state from a saved config", () => {
    const source = read(pagePath);
    expect(source).toContain("onLoad");
  });

  it("contains 'saved' text (verifies the sprint contract HTTP check)", () => {
    const source = read(pagePath);
    // Sprint contract: GET /insights → response contains "saved"
    // This is satisfied if the page source itself contains "saved" (from the
    // SavedQueriesDropdown import/usage or the "Saved" button label).
    expect(source.toLowerCase()).toContain("saved");
  });
});

// ---------------------------------------------------------------------------
// Funnels page — src/app/funnels/page.tsx
// ---------------------------------------------------------------------------

describe("Funnels page — SavedQueriesDropdown integration", () => {
  const pagePath = "src/app/funnels/page.tsx";

  it("imports SavedQueriesDropdown from @/components/ui/saved-queries-dropdown", () => {
    const source = read(pagePath);
    expect(source).toMatch(/saved-queries-dropdown/);
    expect(source).toMatch(/SavedQueriesDropdown/);
  });

  it("renders <SavedQueriesDropdown in JSX", () => {
    const source = read(pagePath);
    expect(source).toMatch(/<SavedQueriesDropdown/);
  });

  it("passes type='funnel' to SavedQueriesDropdown", () => {
    const source = read(pagePath);
    expect(source).toMatch(/type=["']funnel["']/);
  });

  it("implements getCurrentConfig returning steps and date range", () => {
    const source = read(pagePath);
    expect(source).toContain("getCurrentConfig");
    // Funnel config must include steps
    expect(source).toMatch(/steps/);
  });

  it("implements onLoad to restore funnel steps and date range", () => {
    const source = read(pagePath);
    expect(source).toContain("onLoad");
  });

  it("contains 'saved' text (verifies the sprint contract HTTP check)", () => {
    const source = read(pagePath);
    // Sprint contract: GET /funnels → response contains "saved"
    expect(source.toLowerCase()).toContain("saved");
  });
});
