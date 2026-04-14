/**
 * Source-level import migration tests for F28 (Visual Polish).
 *
 * These tests verify that the F28 generator:
 *  1. Removed local duplicate color/constant definitions from each file
 *  2. Added the correct import from the new shared modules
 *
 * All tests use readFileSync to inspect source text — no module imports needed.
 * Tests will FAIL until the generator performs the migrations.
 *
 * F28 sprint contract criteria covered:
 *   - src/app/events/page.tsx imports from @/lib/colors (no local EVENT_COLORS)
 *   - src/components/users/user-timeline.tsx imports from @/lib/colors (no local EVENT_COLORS)
 *   - src/components/insights/trends-chart.tsx imports CHART_COLORS from @/lib/colors (no local CHART_COLORS)
 *   - src/app/insights/page.tsx imports ControlLabel from @/components/ui/control-label (no local definition)
 *   - src/app/funnels/page.tsx imports ControlLabel from @/components/ui/control-label (no local definition)
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// __dirname is src/lib/ — project root is two levels up
function readSrc(relPath: string): string {
  return readFileSync(resolve(__dirname, "../../", relPath), "utf-8");
}

// ---------------------------------------------------------------------------
// 1. src/app/events/page.tsx — EVENT_COLORS migration
// ---------------------------------------------------------------------------

describe("src/app/events/page.tsx — EVENT_COLORS migration", () => {
  const src = readSrc("src/app/events/page.tsx");

  it('imports from "@/lib/colors"', () => {
    expect(src).toMatch(/@\/lib\/colors/);
  });

  it("does not define a local EVENT_COLORS constant", () => {
    // After migration the const declaration must be removed
    expect(src).not.toMatch(/const\s+EVENT_COLORS\s*[=:]/);
  });

  it("does not define a local FALLBACK_COLOR constant", () => {
    expect(src).not.toMatch(/const\s+FALLBACK_COLOR\s*[=:]/);
  });

  it("does not define a local eventBadgeColor function", () => {
    expect(src).not.toMatch(/function\s+eventBadgeColor/);
  });
});

// ---------------------------------------------------------------------------
// 2. src/components/users/user-timeline.tsx — EVENT_COLORS migration
// ---------------------------------------------------------------------------

describe("src/components/users/user-timeline.tsx — EVENT_COLORS migration", () => {
  const src = readSrc("src/components/users/user-timeline.tsx");

  it('imports from "@/lib/colors"', () => {
    expect(src).toMatch(/@\/lib\/colors/);
  });

  it("does not define a local EVENT_COLORS constant", () => {
    expect(src).not.toMatch(/const\s+EVENT_COLORS\s*[=:]/);
  });

  it("does not define a local FALLBACK_COLOR constant", () => {
    expect(src).not.toMatch(/const\s+FALLBACK_COLOR\s*[=:]/);
  });

  it("does not define a local eventBadgeColor function", () => {
    expect(src).not.toMatch(/function\s+eventBadgeColor/);
  });
});

// ---------------------------------------------------------------------------
// 3. src/components/insights/trends-chart.tsx — CHART_COLORS migration
// ---------------------------------------------------------------------------

describe("src/components/insights/trends-chart.tsx — CHART_COLORS migration", () => {
  const src = readSrc("src/components/insights/trends-chart.tsx");

  it('imports CHART_COLORS from "@/lib/colors"', () => {
    expect(src).toMatch(/CHART_COLORS/);
    expect(src).toMatch(/@\/lib\/colors/);
  });

  it("does not define CHART_COLORS as a local constant", () => {
    // The import statement is allowed; only local const/let/var declarations are forbidden
    expect(src).not.toMatch(/const\s+CHART_COLORS\s*[=:]/);
  });
});

// ---------------------------------------------------------------------------
// 4. src/app/insights/page.tsx — ControlLabel migration
// ---------------------------------------------------------------------------

describe("src/app/insights/page.tsx — ControlLabel migration", () => {
  const src = readSrc("src/app/insights/page.tsx");

  it('imports ControlLabel from "@/components/ui/control-label"', () => {
    expect(src).toMatch(/@\/components\/ui\/control-label/);
    expect(src).toMatch(/ControlLabel/);
  });

  it("does not define ControlLabel as a local function", () => {
    expect(src).not.toMatch(/function\s+ControlLabel/);
  });
});

// ---------------------------------------------------------------------------
// 5. src/app/funnels/page.tsx — ControlLabel migration
// ---------------------------------------------------------------------------

describe("src/app/funnels/page.tsx — ControlLabel migration", () => {
  const src = readSrc("src/app/funnels/page.tsx");

  it('imports ControlLabel from "@/components/ui/control-label"', () => {
    expect(src).toMatch(/@\/components\/ui\/control-label/);
    expect(src).toMatch(/ControlLabel/);
  });

  it("does not define ControlLabel as a local function", () => {
    expect(src).not.toMatch(/function\s+ControlLabel/);
  });
});

// ---------------------------------------------------------------------------
// 6. src/components/funnels/funnel-chart.tsx — BAR_COLORS migration
// ---------------------------------------------------------------------------

describe("src/components/funnels/funnel-chart.tsx — BAR_COLORS migration", () => {
  const src = readSrc("src/components/funnels/funnel-chart.tsx");

  it('imports from "@/lib/colors"', () => {
    expect(src).toMatch(/@\/lib\/colors/);
  });

  it("does not define a local BAR_COLORS constant", () => {
    expect(src).not.toMatch(/const\s+BAR_COLORS\s*[=:]/);
  });
});
