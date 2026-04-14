import type React from "react";
import type { FunnelStep } from "@/lib/types/api";

interface FunnelChartProps {
  steps: FunnelStep[];
  overallConversion: number;
}

const BAR_COLORS = [
  "bg-indigo-500",
  "bg-violet-500",
  "bg-purple-500",
  "bg-fuchsia-500",
  "bg-pink-500",
] as const;

export default function FunnelChart({
  steps,
  overallConversion,
}: FunnelChartProps): React.ReactElement {
  if (steps.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-zinc-400 dark:text-zinc-500">
        No funnel data to display.
      </div>
    );
  }

  const step1Count = steps[0]?.count ?? 1;

  return (
    <div className="space-y-1">
      {steps.map((step, index) => {
        const barWidth =
          step1Count > 0 ? Math.round((step.count / step1Count) * 100) : 0;
        const color = BAR_COLORS[index % BAR_COLORS.length];

        return (
          <div key={step.stepNumber}>
            {/* Conversion rate arrow between steps */}
            {index > 0 && (
              <div className="flex items-center gap-2 py-1 pl-4 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="text-zinc-300 dark:text-zinc-600">↓</span>
                <span>
                  {step.conversionFromPrevious}% converted from previous step
                </span>
              </div>
            )}

            {/* Funnel bar row */}
            <div className="flex items-center gap-3">
              {/* Step number badge */}
              <span className="shrink-0 w-6 text-center text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                {step.stepNumber}
              </span>

              {/* Bar + label */}
              <div className="flex-1">
                <div
                  className={`${color} rounded-md transition-all duration-300 flex items-center px-3 py-2`}
                  style={{ width: `${barWidth}%`, minWidth: "8rem" }}
                >
                  <span className="text-sm font-medium text-white truncate">
                    {step.eventName}
                  </span>
                </div>
              </div>

              {/* Count */}
              <span className="shrink-0 w-20 text-right text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                {step.count.toLocaleString()}
              </span>
            </div>
          </div>
        );
      })}

      {/* Overall conversion summary */}
      <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          Overall conversion
        </span>
        <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
          {overallConversion}%
        </span>
      </div>
    </div>
  );
}
