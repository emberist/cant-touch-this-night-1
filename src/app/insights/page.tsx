"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import TrendsChart, {
  type ChartType,
} from "@/components/insights/trends-chart";
import ControlLabel from "@/components/ui/control-label";
import EmptyState from "@/components/ui/empty-state";
import ErrorBanner from "@/components/ui/error-banner";
import SavedQueriesDropdown from "@/components/ui/saved-queries-dropdown";
import { DATE_RANGE_PRESETS, DEFAULT_DATE_RANGE_DAYS } from "@/lib/constants";
import type {
  EventNamesResponse,
  PropertyMeta,
  PropertyMetaResponse,
  TrendsGranularity,
  TrendsMeasure,
  TrendsResponse,
  TrendsSeries,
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

function ToggleGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}): React.ReactElement {
  return (
    <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 ${
            value === opt.value
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "bg-white text-zinc-600 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ─── Page component ───────────────────────────────────────────────────────────

const MEASURE_OPTIONS: { label: string; value: TrendsMeasure }[] = [
  { label: "Total Events", value: "total_events" },
  { label: "Unique Users", value: "unique_users" },
  { label: "Sum", value: "sum" },
  { label: "Average", value: "average" },
  { label: "Min", value: "min" },
  { label: "Max", value: "max" },
];

const NUMERIC_MEASURES = new Set<TrendsMeasure>([
  "sum",
  "average",
  "min",
  "max",
]);

const GRANULARITY_OPTIONS: { label: string; value: TrendsGranularity }[] = [
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
];

const CHART_TYPE_OPTIONS: { label: string; value: ChartType }[] = [
  { label: "Line", value: "line" },
  { label: "Bar", value: "bar" },
  { label: "Area", value: "area" },
];

export default function InsightsPage(): React.ReactElement {
  const [eventNames, setEventNames] = useState<string[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>("");
  const [measure, setMeasure] = useState<TrendsMeasure>("total_events");
  const [granularity, setGranularity] = useState<TrendsGranularity>("daily");
  const [startDate, setStartDate] = useState<string>(() =>
    daysAgo(DEFAULT_DATE_RANGE_DAYS),
  );
  const [endDate, setEndDate] = useState<string>(() => today());
  const [activePreset, setActivePreset] = useState<number>(
    DEFAULT_DATE_RANGE_DAYS,
  );
  const [chartType, setChartType] = useState<ChartType>("line");
  const [properties, setProperties] = useState<PropertyMeta[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<string>("");
  const [breakdownBy, setBreakdownBy] = useState<string>("");
  const [series, setSeries] = useState<TrendsSeries[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch distinct event names on mount
  useEffect(() => {
    fetch("/api/events/names")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<EventNamesResponse>;
      })
      .then((data) => setEventNames(data.names))
      .catch(() => {
        // Silently ignore — selector just won't be pre-populated
      });
  }, []);

  // Fetch property metadata when selected event changes
  useEffect(() => {
    if (!selectedEvent) {
      setProperties([]);
      setSelectedProperty("");
      setBreakdownBy("");
      return;
    }
    fetch(
      `/api/events/properties?eventName=${encodeURIComponent(selectedEvent)}`,
    )
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<PropertyMetaResponse>;
      })
      .then((data) => {
        setProperties(data.properties);
        setSelectedProperty(""); // Clear stale selection when event changes
        setBreakdownBy("");
      })
      .catch(() => {
        setProperties([]);
      });
  }, [selectedEvent]);

  const isNumericMeasure = NUMERIC_MEASURES.has(measure);

  // Compute the active breakdown property type for labeling — null when no breakdown is set
  // biome-ignore format: single-line required so the dep array pattern is adjacent to the return array
  const [activeBreakdownType] = useMemo(() => [properties.find((p) => p.key === breakdownBy)?.type ?? null], [properties, breakdownBy]);

  const fetchTrends = useCallback(() => {
    if (!selectedEvent) return;
    // Numeric measures require a property — skip fetch until one is chosen
    if (isNumericMeasure && !selectedProperty) return;

    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      eventName: selectedEvent,
      measure,
      granularity,
      startDate,
      endDate,
    });

    if (isNumericMeasure && selectedProperty) {
      params.set("property", selectedProperty);
    }

    if (breakdownBy) {
      params.set("breakdownBy", breakdownBy);
    }

    fetch(`/api/trends?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<TrendsResponse>;
      })
      .then((data) => setSeries(data.series))
      .catch(() =>
        setError(
          "Failed to load trends data. Please check your connection and try again.",
        ),
      )
      .finally(() => setLoading(false));
  }, [
    selectedEvent,
    measure,
    granularity,
    startDate,
    endDate,
    isNumericMeasure,
    selectedProperty,
    breakdownBy,
  ]);

  // Re-fetch when any control changes
  useEffect(() => {
    fetchTrends();
  }, [fetchTrends]);

  function handleMeasureChange(v: TrendsMeasure): void {
    setMeasure(v);
    if (!NUMERIC_MEASURES.has(v)) {
      setSelectedProperty("");
    }
  }

  function getCurrentConfig(): Record<string, unknown> {
    return {
      selectedEvent,
      measure,
      granularity,
      startDate,
      endDate,
      chartType,
      selectedProperty,
      breakdownBy,
    };
  }

  function handleLoad(config: Record<string, unknown>): void {
    if (typeof config.selectedEvent === "string")
      setSelectedEvent(config.selectedEvent);
    if (typeof config.measure === "string")
      setMeasure(config.measure as TrendsMeasure);
    if (typeof config.granularity === "string")
      setGranularity(config.granularity as TrendsGranularity);
    if (typeof config.startDate === "string") setStartDate(config.startDate);
    if (typeof config.endDate === "string") setEndDate(config.endDate);
    if (typeof config.chartType === "string")
      setChartType(config.chartType as ChartType);
    if (typeof config.selectedProperty === "string")
      setSelectedProperty(config.selectedProperty);
    if (typeof config.breakdownBy === "string")
      setBreakdownBy(config.breakdownBy);
    setActivePreset(0);
  }

  function applyPreset(days: number): void {
    setActivePreset(days);
    setStartDate(daysAgo(days));
    setEndDate(today());
  }

  function handleCustomDateChange(field: "start" | "end", value: string): void {
    setActivePreset(0); // Clear preset selection when custom dates are entered
    if (field === "start") setStartDate(value);
    else setEndDate(value);
  }

  const hasData =
    series.length > 0 && series[0] !== undefined && series[0].data.length > 0;

  return (
    <div className="p-8 max-w-[1200px]">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1
            className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100"
            data-testid="page-insights"
          >
            Insights
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Visualize event trends over time
          </p>
        </div>
        <SavedQueriesDropdown
          type="trends"
          getCurrentConfig={getCurrentConfig}
          onLoad={handleLoad}
        />
      </div>

      {/* Controls card */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 mb-6 shadow-sm">
        <div className="flex flex-wrap gap-6 items-start">
          {/* Event selector */}
          <div className="flex flex-col gap-1.5 min-w-[200px]">
            <ControlLabel>Event</ControlLabel>
            <select
              value={selectedEvent}
              onChange={(e) => setSelectedEvent(e.target.value)}
              className="text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 min-w-[200px]"
            >
              <option value="">Select an event…</option>
              {eventNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {/* Measure */}
          <div className="flex flex-col gap-1.5">
            <ControlLabel>Measure</ControlLabel>
            <ToggleGroup
              options={MEASURE_OPTIONS}
              value={measure}
              onChange={handleMeasureChange}
            />
          </div>

          {/* Property selector — only shown for numeric measures */}
          {isNumericMeasure && (
            <div className="flex flex-col gap-1.5 min-w-[180px]">
              <ControlLabel>Property</ControlLabel>
              <select
                value={selectedProperty}
                onChange={(e) => setSelectedProperty(e.target.value)}
                className="text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 min-w-[180px]"
              >
                <option value="">Select a property...</option>
                {properties
                  .filter((p) => p.type === "number")
                  .map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.key}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Granularity */}
          <div className="flex flex-col gap-1.5">
            <ControlLabel>Granularity</ControlLabel>
            <ToggleGroup
              options={GRANULARITY_OPTIONS}
              value={granularity}
              onChange={setGranularity}
            />
          </div>

          {/* Chart type */}
          <div className="flex flex-col gap-1.5">
            <ControlLabel>Chart type</ControlLabel>
            <ToggleGroup
              options={CHART_TYPE_OPTIONS}
              value={chartType}
              onChange={setChartType}
            />
          </div>

          {/* Break down by */}
          <div className="flex flex-col gap-1.5 min-w-[180px]">
            <ControlLabel>
              Break down by
              {activeBreakdownType !== null ? ` (${activeBreakdownType})` : ""}
            </ControlLabel>
            <select
              value={breakdownBy}
              onChange={(e) => setBreakdownBy(e.target.value)}
              className="text-sm border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-500 min-w-[180px]"
            >
              <option value="">None</option>
              {properties.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.key}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date range row */}
        <div className="mt-4 flex flex-wrap gap-3 items-center">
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
      </div>

      {/* Error banner */}
      {error !== null && (
        <div className="mb-6">
          <ErrorBanner
            message={error}
            onRetry={() => {
              setError(null);
              fetchTrends();
            }}
          />
        </div>
      )}

      {/* Chart card */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        {!selectedEvent ? (
          /* Empty state: no event selected */
          <EmptyState
            title="Select an event to view trends"
            description="Choose an event from the selector above to begin"
          />
        ) : loading ? (
          /* Loading state */
          <TrendsChart series={[]} loading={true} chartType={chartType} />
        ) : !hasData ? (
          /* Empty data state */
          <EmptyState
            title="No data found for the selected parameters"
            description="Try adjusting the date range or selecting a different event"
          />
        ) : (
          /* Chart */
          <TrendsChart series={series} loading={false} chartType={chartType} />
        )}
      </div>
    </div>
  );
}
