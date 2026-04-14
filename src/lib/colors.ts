/**
 * Shared color constants for MiniPanel (F28).
 *
 * Single source of truth for:
 *  - EVENT_BADGE_COLORS  — Tailwind class strings for event name badges
 *  - CHART_COLORS        — Hex color array for Recharts series
 *  - FUNNEL_STEP_COLORS  — Tailwind bg-* class strings for funnel bars
 *  - eventBadgeColor()   — Helper to look up badge classes with fallback
 */

// ─── Event badge color map ────────────────────────────────────────────────────

export const EVENT_BADGE_COLORS: Record<string, string> = {
  "Page Viewed":
    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "Button Clicked":
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "Signup Started":
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  "Signup Completed":
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  "Purchase Completed":
    "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  "Feature Used":
    "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

const FALLBACK_BADGE_COLOR =
  "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";

/**
 * Returns the Tailwind badge class string for a given event name.
 * Falls back to a neutral zinc palette for unknown event types.
 */
export function eventBadgeColor(name: string): string {
  return EVENT_BADGE_COLORS[name] ?? FALLBACK_BADGE_COLOR;
}

// ─── Chart hex palette ────────────────────────────────────────────────────────
// Used by Recharts props (stroke, fill) — must be hex strings, not Tailwind classes.

export const CHART_COLORS: string[] = [
  "#6366f1",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#f97316",
  "#ec4899",
  "#14b8a6",
  "#84cc16",
];

// ─── Funnel step palette ──────────────────────────────────────────────────────
// Tailwind bg-* class strings applied directly in JSX (not Recharts).

export const FUNNEL_STEP_COLORS: string[] = [
  "bg-indigo-500",
  "bg-violet-500",
  "bg-purple-500",
  "bg-fuchsia-500",
  "bg-pink-500",
];
