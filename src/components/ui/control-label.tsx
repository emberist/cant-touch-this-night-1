import type React from "react";

interface ControlLabelProps {
  children: React.ReactNode;
}

/**
 * Shared label for form controls — uppercase, small, semibold.
 * Extracted from insights/page.tsx and funnels/page.tsx (F28).
 */
export default function ControlLabel({
  children,
}: ControlLabelProps): React.ReactElement {
  return (
    <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
      {children}
    </span>
  );
}
