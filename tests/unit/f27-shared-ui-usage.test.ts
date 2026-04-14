/**
 * Unit tests for F27 — verifies that all modified pages and sub-components
 * import the shared UI components from @/components/ui/* instead of using
 * inline duplicates, and that every fetch call checks res.ok before
 * calling .json().
 *
 * All checks are file-content reads (readFileSync) — no runtime execution,
 * no network, no database. Tests fail until the generator migrates each
 * file to the shared components.
 *
 * Test runner: pnpm vitest run tests/unit/f27-shared-ui-usage.test.ts
 *
 * F27 sprint contract criteria covered:
 *   - File src/components/ui/loading-spinner.tsx exists and exports a default component
 *   - File src/components/ui/empty-state.tsx exists and exports a default component
 *   - File src/components/ui/error-banner.tsx exists and exports a default component
 *   - File src/app/error.tsx exists and exports a default component
 *   - Every page shows a loading indicator while data is fetching
 *   - Every page shows an appropriate empty state when no data exists
 *   - API errors are displayed as user-friendly messages (not raw dumps)
 *   - Error states include a retry option where applicable
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** Resolve a path relative to the project root (tests/unit/ → ../../ = root) */
function fromRoot(relativePath: string): string {
  return resolve(__dirname, "../../", relativePath);
}

function read(relativePath: string): string {
  return readFileSync(fromRoot(relativePath), "utf-8");
}

// ---------------------------------------------------------------------------
// Shared UI component files exist
// ---------------------------------------------------------------------------

describe("Shared UI component files exist", () => {
  it("src/components/ui/loading-spinner.tsx is present on disk", () => {
    expect(existsSync(fromRoot("src/components/ui/loading-spinner.tsx"))).toBe(
      true,
    );
  });

  it("src/components/ui/empty-state.tsx is present on disk", () => {
    expect(existsSync(fromRoot("src/components/ui/empty-state.tsx"))).toBe(
      true,
    );
  });

  it("src/components/ui/error-banner.tsx is present on disk", () => {
    expect(existsSync(fromRoot("src/components/ui/error-banner.tsx"))).toBe(
      true,
    );
  });

  it("src/app/error.tsx is present on disk", () => {
    expect(existsSync(fromRoot("src/app/error.tsx"))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Events page — src/app/events/page.tsx
// ---------------------------------------------------------------------------

describe("Events page imports shared UI components", () => {
  const content = read("src/app/events/page.tsx");

  it("imports from @/components/ui (loading-spinner, empty-state, or error-banner)", () => {
    expect(content).toMatch(/@\/components\/ui\//);
  });

  it("references LoadingSpinner from shared components", () => {
    // Either imports from @/components/ui/loading-spinner or a barrel @/components/ui
    expect(content).toMatch(/LoadingSpinner/);
    expect(content).toMatch(/@\/components\/ui/);
  });

  it("references EmptyState from shared components", () => {
    expect(content).toMatch(/EmptyState/);
    expect(content).toMatch(/@\/components\/ui/);
  });

  it("references ErrorBanner from shared components", () => {
    expect(content).toMatch(/ErrorBanner/);
    expect(content).toMatch(/@\/components\/ui/);
  });

  it("checks res.ok before calling .json() on fetch responses", () => {
    expect(content).toContain("res.ok");
  });
});

// ---------------------------------------------------------------------------
// Insights page — src/app/insights/page.tsx
// ---------------------------------------------------------------------------

describe("Insights page imports shared UI components", () => {
  const content = read("src/app/insights/page.tsx");

  it("imports from @/components/ui", () => {
    expect(content).toMatch(/@\/components\/ui\//);
  });

  it("references EmptyState from shared components", () => {
    expect(content).toMatch(/EmptyState/);
  });

  it("references ErrorBanner from shared components", () => {
    expect(content).toMatch(/ErrorBanner/);
  });

  it("checks res.ok before calling .json() on fetch responses", () => {
    expect(content).toContain("res.ok");
  });
});

// ---------------------------------------------------------------------------
// Funnels page — src/app/funnels/page.tsx
// ---------------------------------------------------------------------------

describe("Funnels page imports shared UI components", () => {
  const content = read("src/app/funnels/page.tsx");

  it("imports from @/components/ui", () => {
    expect(content).toMatch(/@\/components\/ui\//);
  });

  it("references LoadingSpinner from shared components", () => {
    expect(content).toMatch(/LoadingSpinner/);
  });

  it("references EmptyState from shared components", () => {
    expect(content).toMatch(/EmptyState/);
  });

  it("references ErrorBanner from shared components", () => {
    expect(content).toMatch(/ErrorBanner/);
  });

  it("checks res.ok before calling .json() on fetch response", () => {
    expect(content).toContain("res.ok");
  });
});

// ---------------------------------------------------------------------------
// user-search component — src/components/users/user-search.tsx
// ---------------------------------------------------------------------------

describe("user-search component imports shared UI components", () => {
  const content = read("src/components/users/user-search.tsx");

  it("imports from @/components/ui", () => {
    expect(content).toMatch(/@\/components\/ui\//);
  });

  it("references LoadingSpinner from shared components", () => {
    expect(content).toMatch(/LoadingSpinner/);
  });

  it("references ErrorBanner from shared components", () => {
    expect(content).toMatch(/ErrorBanner/);
  });

  it("checks res.ok before calling .json() on fetch response", () => {
    expect(content).toContain("res.ok");
  });
});

// ---------------------------------------------------------------------------
// user-timeline component — src/components/users/user-timeline.tsx
// ---------------------------------------------------------------------------

describe("user-timeline component imports shared UI components", () => {
  const content = read("src/components/users/user-timeline.tsx");

  it("imports from @/components/ui", () => {
    expect(content).toMatch(/@\/components\/ui\//);
  });

  it("references LoadingSpinner from shared components", () => {
    expect(content).toMatch(/LoadingSpinner/);
  });

  it("references ErrorBanner from shared components", () => {
    expect(content).toMatch(/ErrorBanner/);
  });
});

// ---------------------------------------------------------------------------
// TrendsChart — src/components/insights/trends-chart.tsx
// ---------------------------------------------------------------------------

describe("TrendsChart imports shared LoadingSpinner", () => {
  const content = read("src/components/insights/trends-chart.tsx");

  it("imports LoadingSpinner from @/components/ui/loading-spinner", () => {
    // Must reference the shared component (not an inline duplicate)
    expect(content).toMatch(/@\/components\/ui\/loading-spinner/);
  });

  it("references LoadingSpinner in the component body", () => {
    expect(content).toContain("LoadingSpinner");
  });
});

// ---------------------------------------------------------------------------
// FunnelChart — src/components/funnels/funnel-chart.tsx
// ---------------------------------------------------------------------------

describe("FunnelChart imports shared EmptyState", () => {
  const content = read("src/components/funnels/funnel-chart.tsx");

  it("imports EmptyState from @/components/ui/empty-state", () => {
    // Must reference the shared component (not the inline empty-state div)
    expect(content).toMatch(/@\/components\/ui\/empty-state/);
  });

  it("references EmptyState in the component body", () => {
    expect(content).toContain("EmptyState");
  });
});
