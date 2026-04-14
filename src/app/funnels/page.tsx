"use client";

import { useCallback, useEffect, useState } from "react";
import FunnelChart from "@/components/funnels/funnel-chart";
import ControlLabel from "@/components/ui/control-label";
import EmptyState from "@/components/ui/empty-state";
import ErrorBanner from "@/components/ui/error-banner";
import LoadingSpinner from "@/components/ui/loading-spinner";
import SavedQueriesDropdown from "@/components/ui/saved-queries-dropdown";
import {
  DATE_RANGE_PRESETS,
  DEFAULT_DATE_RANGE_DAYS,
  FUNNEL_MAX_STEPS,
  FUNNEL_MIN_STEPS,
} from "@/lib/constants";
import type {
  EventNamesResponse,
  FunnelRequest,
  FunnelResponse,
} from "@/lib/types/api";

// ─── Date helpers ─────────────────────────────────────────────────────────────

function toYMD(d: Date): string {
  return d.toISOString().split("T")[0] as string;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toYMD(d);
}

function today(): string {
  return toYMD(new Date());
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// ─── Page component ───────────────────────────────────────────────────────────

export default function FunnelsPage(): React.ReactElement {
  const [eventNames, setEventNames] = useState<string[]>([]);
  const [steps, setSteps] = useState<string[]>(["", ""]);
  const [startDate, setStartDate] = useState<string>(() =>
    daysAgo(DEFAULT_DATE_RANGE_DAYS),
  );
  const [endDate, setEndDate] = useState<string>(() => today());
  const [activePreset, setActivePreset] = useState<number>(
    DEFAULT_DATE_RANGE_DAYS,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FunnelResponse | null>(null);

  // Fetch distinct event names on mount
  useEffect(() => {
    fetch("/api/events/names")
      .then((res) => res.json() as Promise<EventNamesResponse>)
      .then((data) => setEventNames(data.names))
      .catch(() => {
        // Silently ignore — dropdowns just won't be pre-populated
      });
  }, []);

  function applyPreset(days: number): void {
    setActivePreset(days);
    setStartDate(daysAgo(days));
    setEndDate(today());
  }

  function handleCustomDateChange(field: "start" | "end", value: string): void {
    setActivePreset(0);
    if (field === "start") setStartDate(value);
    else setEndDate(value);
  }

  function handleStepChange(index: number, value: string): void {
    setSteps((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function addStep(): void {
    if (steps.length < FUNNEL_MAX_STEPS) {
      setSteps((prev) => [...prev, ""]);
    }
  }

  function removeStep(index: number): void {
    if (steps.length > FUNNEL_MIN_STEPS) {
      setSteps((prev) => prev.filter((_, i) => i !== index));
    }
  }

  const filledSteps = steps.filter((s) => s.trim() !== "");
  const canAnalyze = filledSteps.length >= FUNNEL_MIN_STEPS;

  function getCurrentConfig(): Record<string, unknown> {
    return { steps, startDate, endDate };
  }

  function handleLoad(config: Record<string, unknown>): void {
    const defaults: Record<string, unknown> = {
      steps: ["", ""],
      startDate: daysAgo(DEFAULT_DATE_RANGE_DAYS),
      endDate: today(),
    };
    const restored = { ...defaults, ...config };

    if (Array.isArray(restored.steps)) {
      const loaded = (restored.steps as unknown[]).filter(
        (s) => typeof s === "string",
      );
      if (loaded.length >= FUNNEL_MIN_STEPS) {
        setSteps(loaded as string[]);
      }
    }
    if (typeof restored.startDate === "string")
      setStartDate(restored.startDate);
    if (typeof restored.endDate === "string") setEndDate(restored.endDate);
    setActivePreset(0);
    setResult(null);
  }

  const analyze = useCallback(() => {
    if (!canAnalyze) return;

    const body: FunnelRequest = {
      steps: filledSteps,
      startDate,
      endDate,
    };

    setLoading(true);
    setError(null);
    setResult(null);

    fetch("/api/funnels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<FunnelResponse>;
      })
      .then((data) => setResult(data))
      .catch(() =>
        setError(
          "Failed to compute funnel. Please check your connection and try again.",
        ),
      )
      .finally(() => setLoading(false));
  }, [canAnalyze, filledSteps, startDate, endDate]);

  return (
    <div className="p-8 max-w-[900px]">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
            data-testid="page-funnels"
          >
            Funnels
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Analyze conversion through sequences of events
          </p>
        </div>
        <SavedQueriesDropdown
          type="funnel"
          getCurrentConfig={getCurrentConfig}
          onLoad={handleLoad}
        />
      </div>

      {/* Controls card */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 mb-6 shadow-sm">
        {/* Step builder */}
        <div className="mb-5">
          <ControlLabel>Funnel steps</ControlLabel>
          <div className="mt-2 space-y-2">
            {steps.map((step, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: steps have no stable id
              <div key={index} className="flex items-center gap-2">
                <span className="shrink-0 w-6 text-center text-xs font-semibold text-zinc-400 dark:text-zinc-500">
                  {index + 1}
                </span>
                <select
                  value={step}
                  onChange={(e) => handleStepChange(index, e.target.value)}
                  className="flex-1 text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
                >
                  <option value="">Select an event…</option>
                  {eventNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                {steps.length > FUNNEL_MIN_STEPS && (
                  <button
                    type="button"
                    onClick={() => removeStep(index)}
                    className="shrink-0 text-sm text-zinc-400 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 transition-colors px-2 py-1"
                    aria-label={`Remove step ${index + 1}`}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addStep}
            disabled={steps.length >= FUNNEL_MAX_STEPS}
            className="mt-3 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            + Add Step
          </button>
        </div>

        {/* Date range row */}
        <div className="flex flex-wrap gap-3 items-center border-t border-zinc-100 dark:border-zinc-800 pt-4">
          <ControlLabel>Date range</ControlLabel>
          <div className="flex items-center gap-1.5">
            {DATE_RANGE_PRESETS.map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => applyPreset(days)}
                className={`px-2.5 py-1 text-sm rounded-md border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 ${
                  activePreset === days
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700"
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleCustomDateChange("start", e.target.value)}
              className="text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-2.5 py-1 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
            />
            <span className="text-sm text-zinc-400 dark:text-zinc-500">—</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleCustomDateChange("end", e.target.value)}
              className="text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-2.5 py-1 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500"
            />
          </div>
        </div>

        {/* Analyze button */}
        <div className="mt-4">
          <button
            type="button"
            onClick={analyze}
            disabled={!canAnalyze || loading}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {loading ? "Analyzing…" : "Analyze"}
          </button>
        </div>
      </div>

      {/* Error banner */}
      {error !== null && (
        <div className="mb-6">
          <ErrorBanner
            message={error}
            onRetry={() => {
              setError(null);
              analyze();
            }}
          />
        </div>
      )}

      {/* Results card */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        {loading ? (
          <LoadingSpinner label="Analyzing…" />
        ) : result !== null ? (
          <FunnelChart
            steps={result.steps}
            overallConversion={result.overallConversion}
          />
        ) : (
          <EmptyState
            title="Define funnel steps and click Analyze"
            description={`Select at least ${FUNNEL_MIN_STEPS} events to begin`}
          />
        )}
      </div>
    </div>
  );
}
