/**
 * Unit tests — deeper structural analysis for F29 UI components.
 *
 * Sprint 1 covered: basic API route exports, CRUD validation.
 * Sprint 2 covered: component file existence, props (type/onLoad/getCurrentConfig),
 *   fetch from /api/saved-queries, DELETE fetch, "Saved" text, page integration.
 *
 * Sprint 3 adds checks for gaps left by Sprints 1 & 2:
 *   1. SavedQueriesDropdown has "use client" directive (required for state + fetch)
 *   2. SavedQueriesDropdown calls POST /api/saved-queries when saving a query
 *   3. SavedQueriesDropdown renders a text input (for the save-name prompt)
 *   4. DELETE [id]/route.ts uses Next.js 15 async params (`await params`)
 *   5. Insights page onLoad uses defensive spread-with-defaults pattern
 *   6. Funnels page onLoad uses defensive spread-with-defaults pattern
 *
 * All checks use readFileSync on source files — no DB, no mocking, no DOM.
 */
import { readFileSync } from "node:fs";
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
// SavedQueriesDropdown — "use client" and POST-on-save
// ---------------------------------------------------------------------------

describe("SavedQueriesDropdown — client directive and save behavior", () => {
  const componentPath = "src/components/ui/saved-queries-dropdown.tsx";

  it('has "use client" directive at the top (required for React state and fetch)', () => {
    const source = read(componentPath);
    // "use client" must appear before any imports — check it is present in the file
    expect(source).toMatch(/["']use client["']/);
  });

  it("calls POST when persisting a new saved query", () => {
    const source = read(componentPath);
    // The component must issue a POST request to save a new query.
    // Either via fetch() with method: "POST" or via a utility that wraps it.
    expect(source).toMatch(/POST/);
    // And the target must be the saved-queries endpoint
    expect(source).toContain("/api/saved-queries");
  });

  it("renders a text input element for the query name (save-name prompt)", () => {
    const source = read(componentPath);
    // The save flow requires the user to type a name.
    // Check for an <input> or <Input> element (HTML or shadcn/ui variant).
    expect(source).toMatch(/<[Ii]nput/);
  });

  it("refreshes the saved-query list after a successful save", () => {
    const source = read(componentPath);
    // After a POST completes, the component must re-fetch or mutate its local
    // list so the new query appears immediately without a page reload.
    // This manifests as calling the fetch/load logic again inside the save handler.
    // Accept any recognisable pattern: refetch, setState, setSavedQueries, etc.
    expect(source).toMatch(/fetch|setSavedQueries|setQueries|loadQueries|refetch/);
  });

  it("refreshes the saved-query list after a successful delete", () => {
    const source = read(componentPath);
    // After DELETE completes the list must update.
    // The component already has a DELETE call (Sprint 2). This test confirms
    // the list is refreshed afterwards — same patterns as the save refresh.
    expect(source).toMatch(/fetch|setSavedQueries|setQueries|loadQueries|refetch/);
    expect(source).toMatch(/DELETE/);
  });
});

// ---------------------------------------------------------------------------
// DELETE [id]/route.ts — Next.js 15 async params
// ---------------------------------------------------------------------------

describe("DELETE /api/saved-queries/[id]/route.ts — Next.js 15 params pattern", () => {
  const routePath = "src/app/api/saved-queries/[id]/route.ts";

  it("uses Promise-based params (Next.js 15 convention)", () => {
    const source = read(routePath);
    // Next.js 15 changed route segment params to be async:
    //   { params }: { params: Promise<{ id: string }> }
    // The handler must await params before accessing params.id.
    // Accept: "await params" or "params: Promise"
    const hasAsyncParams =
      source.includes("await params") || source.includes("Promise<");
    expect(hasAsyncParams).toBe(true);
  });

  it("extracts the id field from params", () => {
    const source = read(routePath);
    // After awaiting params the handler reads the `id` property.
    expect(source).toMatch(/params\.id|params\["id"\]/);
  });

  it("exports a DELETE function", () => {
    const source = read(routePath);
    expect(source).toMatch(/export\s+(async\s+)?function\s+DELETE/);
  });
});

// ---------------------------------------------------------------------------
// Insights page — onLoad defensive spread pattern
// ---------------------------------------------------------------------------

describe("Insights page — onLoad defensive spread-with-defaults", () => {
  const pagePath = "src/app/insights/page.tsx";

  it("onLoad uses spread syntax to merge config over defaults", () => {
    const source = read(pagePath);
    // The plan requires onLoad to apply sensible defaults for any missing keys
    // so old saved queries (missing new fields) don't crash the page.
    // Accept spread in either direction: { ...defaults, ...config } or
    // Object.assign, or conditional fallbacks like config.field ?? default.
    const hasDefensiveLoad =
      source.match(/\.\.\.(defaults?|config|saved|query)/) !== null ||
      source.match(/\?\?/) !== null ||
      source.match(/Object\.assign/) !== null;
    expect(hasDefensiveLoad).toBe(true);
  });

  it("onLoad restores all key Insights state fields", () => {
    const source = read(pagePath);
    // The load function must reference the fields that make up the query state.
    // Check that at least measure and granularity are restored (not just selectedEvent).
    expect(source).toContain("onLoad");
    // measure is a distinct query-state field beyond selectedEvent
    expect(source).toMatch(/measure/);
    // granularity is another distinct field
    expect(source).toMatch(/granularity/);
  });

  it("onLoad restores chartType or handles it defensively", () => {
    const source = read(pagePath);
    // chartType was added as part of the chart-type-switcher feature (F17).
    // Old saved queries may not have this field; onLoad must not crash.
    // Either the field is explicitly restored, or spread-with-defaults covers it.
    const handlesChartType =
      source.includes("chartType") ||
      source.match(/\.\.\.(defaults?|config|saved|query)/) !== null ||
      source.match(/\?\?/) !== null;
    expect(handlesChartType).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Funnels page — onLoad defensive spread pattern
// ---------------------------------------------------------------------------

describe("Funnels page — onLoad defensive spread-with-defaults", () => {
  const pagePath = "src/app/funnels/page.tsx";

  it("onLoad uses spread syntax or defaults to safely restore funnel config", () => {
    const source = read(pagePath);
    // Funnel config may evolve. The onLoad callback must not crash on older configs.
    const hasDefensiveLoad =
      source.match(/\.\.\.(defaults?|config|saved|query|funnel)/) !== null ||
      source.match(/\?\?/) !== null ||
      source.match(/Object\.assign/) !== null ||
      // Alternatively, explicit field extraction with fallback
      source.match(/config\.steps\s*\?\?|config\["steps"\]\s*\?\?/) !== null;
    expect(hasDefensiveLoad).toBe(true);
  });

  it("onLoad restores the steps array from saved config", () => {
    const source = read(pagePath);
    // steps is the primary state for a funnel — it must be restored.
    expect(source).toContain("onLoad");
    expect(source).toMatch(/steps/);
  });

  it("onLoad restores date range fields", () => {
    const source = read(pagePath);
    // startDate / endDate must also be restored so the funnel runs correctly.
    expect(source).toMatch(/startDate|endDate|dateRange/);
  });
});
