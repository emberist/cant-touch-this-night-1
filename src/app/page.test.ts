/**
 * Unit tests for src/app/page.tsx (root page).
 *
 * The root page must call redirect('/events') so the browser is sent to the
 * Event Explorer.  In Next.js App Router, redirect() from next/navigation
 * throws a special NEXT_REDIRECT error at runtime; we mock the module so we
 * can capture the call without the throw propagating.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

// vi.mock is hoisted — must appear before any import that uses next/navigation
vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

import { redirect } from "next/navigation";
import Home from "./page";

describe("Home (root page /)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls redirect exactly once", () => {
    try {
      Home();
    } catch {
      // Next.js redirect() may throw a special error — that is expected
    }
    expect(vi.mocked(redirect)).toHaveBeenCalledTimes(1);
  });

  it("redirects to /events", () => {
    try {
      Home();
    } catch {
      // ignore Next.js redirect throw
    }
    expect(vi.mocked(redirect)).toHaveBeenCalledWith("/events");
  });
});
