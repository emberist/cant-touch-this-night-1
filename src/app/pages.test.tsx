/**
 * Unit tests for the four section placeholder pages.
 *
 * Each page is a plain server component (no hooks, no async, no Next.js
 * server APIs) so it can be rendered to a static HTML string with
 * react-dom/server in the Node test environment.
 *
 * Criteria covered:
 *   - /events  → renders "Event Explorer" + data-testid="page-events"
 *   - /insights → renders "Insights" + data-testid="page-insights"
 *   - /funnels  → renders "Funnels" + data-testid="page-funnels"
 *   - /users    → renders "Users" + data-testid="page-users"
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import EventExplorerPage from "./events/page";
import FunnelsPage from "./funnels/page";
import InsightsPage from "./insights/page";
import UsersPage from "./users/page";

// ---------------------------------------------------------------------------
// Event Explorer (/events)
// ---------------------------------------------------------------------------

describe("EventExplorerPage", () => {
  it('renders the text "Event Explorer"', () => {
    const html = renderToStaticMarkup(React.createElement(EventExplorerPage));
    expect(html).toContain("Event Explorer");
  });

  it('renders an element with data-testid="page-events"', () => {
    const html = renderToStaticMarkup(React.createElement(EventExplorerPage));
    expect(html).toContain('data-testid="page-events"');
  });

  it("exports a default function component", () => {
    expect(typeof EventExplorerPage).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// Insights (/insights)
// ---------------------------------------------------------------------------

describe("InsightsPage", () => {
  it('renders the text "Insights"', () => {
    const html = renderToStaticMarkup(React.createElement(InsightsPage));
    expect(html).toContain("Insights");
  });

  it('renders an element with data-testid="page-insights"', () => {
    const html = renderToStaticMarkup(React.createElement(InsightsPage));
    expect(html).toContain('data-testid="page-insights"');
  });

  it("exports a default function component", () => {
    expect(typeof InsightsPage).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// Funnels (/funnels)
// ---------------------------------------------------------------------------

describe("FunnelsPage", () => {
  it('renders the text "Funnels"', () => {
    const html = renderToStaticMarkup(React.createElement(FunnelsPage));
    expect(html).toContain("Funnels");
  });

  it('renders an element with data-testid="page-funnels"', () => {
    const html = renderToStaticMarkup(React.createElement(FunnelsPage));
    expect(html).toContain('data-testid="page-funnels"');
  });

  it("exports a default function component", () => {
    expect(typeof FunnelsPage).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// Users (/users)
// ---------------------------------------------------------------------------

describe("UsersPage", () => {
  it('renders the text "Users"', () => {
    const html = renderToStaticMarkup(React.createElement(UsersPage));
    expect(html).toContain("Users");
  });

  it('renders an element with data-testid="page-users"', () => {
    const html = renderToStaticMarkup(React.createElement(UsersPage));
    expect(html).toContain('data-testid="page-users"');
  });

  it("exports a default function component", () => {
    expect(typeof UsersPage).toBe("function");
  });
});
