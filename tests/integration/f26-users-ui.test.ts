/**
 * F26 — Integration tests for Users page UI structure.
 *
 * Covers sprint contract criteria from features/F26-plan.md not already
 * covered by f24/f25 API tests or the unit tests in
 * src/components/users/user-search.test.ts and user-timeline.test.ts:
 *
 *   - HTTP: GET /users contains an <input element for search
 *     → Verified by static render: UsersPage SSR output includes <input
 *   - File src/app/users/page.tsx contains "use client" and renders a search input
 *     → Verified by file content check + static render
 *   - File src/app/users/[userId]/page.tsx exists and is a valid page component
 *     → Verified by import + function type check
 *
 * Pattern: static render (renderToStaticMarkup) for UsersPage, direct import
 * for UserProfilePage — no server startup required.
 *
 * Note: F24 and F25 integration tests already exhaustively cover the API
 * behaviour (search by userId/deviceId, profile detail, identity cluster,
 * timestamps, chronological ordering, anonymous events, pagination).
 * These tests focus on the F26-specific UI contract.
 */

import React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

// ---------------------------------------------------------------------------
// Import page components
// ---------------------------------------------------------------------------

import UsersPage from "@/app/users/page";
import UserProfilePage from "@/app/users/[userId]/page";

// ---------------------------------------------------------------------------
// Users page — search input present in rendered output
// ---------------------------------------------------------------------------

describe("F26 — UsersPage (/users)", () => {
  it('renders a search <input> element in the initial HTML', () => {
    const html = renderToStaticMarkup(React.createElement(UsersPage));
    // The search input is unconditionally rendered in UserSearch's initial state
    expect(html).toContain("<input");
  });

  it('renders data-testid="page-users" in the HTML', () => {
    const html = renderToStaticMarkup(React.createElement(UsersPage));
    expect(html).toContain('data-testid="page-users"');
  });

  it('renders the "Users" heading', () => {
    const html = renderToStaticMarkup(React.createElement(UsersPage));
    expect(html).toContain("Users");
  });

  it('renders a placeholder/description for searching', () => {
    const html = renderToStaticMarkup(React.createElement(UsersPage));
    // Should have some search-related text
    expect(html.toLowerCase()).toMatch(/search|user id|email|device/i);
  });
});

// ---------------------------------------------------------------------------
// Users page — "use client" directive present in source
// ---------------------------------------------------------------------------

describe('F26 — UsersPage source contains "use client" directive', () => {
  it('src/app/users/page.tsx starts with "use client"', () => {
    const root = join(process.cwd());
    const content = readFileSync(join(root, "src/app/users/page.tsx"), "utf-8");
    // The file must have "use client" as the generator declared
    expect(content).toContain('"use client"');
  });
});

// ---------------------------------------------------------------------------
// User profile page — valid exportable async function component
// ---------------------------------------------------------------------------

describe("F26 — UserProfilePage (/users/[userId])", () => {
  it("exports a default function (async server component)", () => {
    expect(typeof UserProfilePage).toBe("function");
  });

  it("default export is a named function (not anonymous)", () => {
    // Named async functions have a non-empty name property
    expect(UserProfilePage.name.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// User search component — helper exports present
// ---------------------------------------------------------------------------

describe("F26 — UserSearch helper exports (from user-search.tsx)", () => {
  it("formatLastSeen, getUserDisplayLabel, buildUserProfilePath are exported", async () => {
    const mod = await import("@/components/users/user-search");
    expect(typeof mod.formatLastSeen).toBe("function");
    expect(typeof mod.getUserDisplayLabel).toBe("function");
    expect(typeof mod.buildUserProfilePath).toBe("function");
  });

  it("default export (UserSearch component) is a function", async () => {
    const mod = await import("@/components/users/user-search");
    expect(typeof mod.default).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// User timeline component — helper exports present
// ---------------------------------------------------------------------------

describe("F26 — UserTimeline helper exports (from user-timeline.tsx)", () => {
  it("formatEventTimestamp and getSourceDeviceLabel are exported", async () => {
    const mod = await import("@/components/users/user-timeline");
    expect(typeof mod.formatEventTimestamp).toBe("function");
    expect(typeof mod.getSourceDeviceLabel).toBe("function");
  });

  it("default export (UserTimeline component) is a function", async () => {
    const mod = await import("@/components/users/user-timeline");
    expect(typeof mod.default).toBe("function");
  });
});

// ---------------------------------------------------------------------------
// buildUserProfilePath — anonymous user routing convention
// ---------------------------------------------------------------------------

describe("F26 — anonymous user routing convention", () => {
  it('buildUserProfilePath with null userId produces a path prefixed with /users/device:', async () => {
    const { buildUserProfilePath } = await import("@/components/users/user-search");
    const path = buildUserProfilePath(null, "device-abc");
    expect(path).toContain("device:");
    expect(path.startsWith("/users/")).toBe(true);
  });

  it('buildUserProfilePath with a userId does NOT include device: prefix', async () => {
    const { buildUserProfilePath } = await import("@/components/users/user-search");
    const path = buildUserProfilePath("alice@example.com", "device-abc");
    expect(path).not.toContain("device:");
    expect(path).toContain("alice@example.com");
  });
});
