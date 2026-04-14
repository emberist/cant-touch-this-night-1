"use client";

import type { CSSProperties } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TrendsSeries } from "@/lib/types/api";

// ─── Chart palette ────────────────────────────────────────────────────────────

const CHART_COLORS = [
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

// ─── Formatters ───────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatValue(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(value);
}

// ─── Data transformer ─────────────────────────────────────────────────────────

type ChartRow = Record<string, number | string>;

function mergeSeriesData(series: TrendsSeries[]): ChartRow[] {
  if (series.length === 0) return [];
  const dateSet = new Set<string>();
  for (const s of series) {
    for (const dp of s.data) dateSet.add(dp.date);
  }
  const sortedDates = Array.from(dateSet).sort();
  return sortedDates.map((date) => {
    const row: ChartRow = { date };
    for (const s of series) {
      const dp = s.data.find((d) => d.date === date);
      row[s.name] = dp?.value ?? 0;
    }
    return row;
  });
}

// ─── Shared tooltip style ─────────────────────────────────────────────────────

const tooltipContentStyle: CSSProperties = {
  backgroundColor: "#18181b",
  border: "1px solid #3f3f46",
  borderRadius: "8px",
  fontSize: "12px",
};
const tooltipLabelStyle: CSSProperties = {
  color: "#a1a1aa",
  marginBottom: "4px",
};
const axisTickStyle = { fontSize: 11, fill: "#a1a1aa" } as const;
const legendStyle: CSSProperties = {
  fontSize: "12px",
  paddingTop: "12px",
};

// ─── Props ────────────────────────────────────────────────────────────────────

export type ChartType = "line" | "bar" | "area";

export interface TrendsChartProps {
  series: TrendsSeries[];
  loading?: boolean;
  chartType?: ChartType;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function TrendsChart({
  series,
  loading = false,
  chartType = "line",
}: TrendsChartProps): React.ReactElement {
  const data = mergeSeriesData(series);
  const showLegend = series.length > 1;

  const commonAxisProps = {
    xAxis: (
      <XAxis
        dataKey="date"
        tickFormatter={formatDate}
        tick={axisTickStyle}
        axisLine={{ stroke: "rgba(161,161,170,0.3)" }}
        tickLine={false}
      />
    ),
    yAxis: (
      <YAxis
        tickFormatter={formatValue}
        tick={axisTickStyle}
        axisLine={false}
        tickLine={false}
        width={48}
      />
    ),
    grid: (
      <CartesianGrid
        strokeDasharray="3 3"
        stroke="rgba(161,161,170,0.15)"
        vertical={false}
      />
    ),
    tooltip: (
      <Tooltip
        contentStyle={tooltipContentStyle}
        labelStyle={tooltipLabelStyle}
        labelFormatter={(label) => formatDate(String(label))}
        formatter={(value, name) =>
          [formatValue(Number(value)), String(name)] as [string, string]
        }
        itemStyle={{ color: "#e4e4e7" }}
      />
    ),
    legend: showLegend ? <Legend wrapperStyle={legendStyle} /> : null,
  };

  const chartMargin = { top: 8, right: 16, left: 4, bottom: 4 };

  if (loading) {
    return (
      <div className="w-full h-[360px] flex items-center justify-center">
        <div className="w-5 h-5 border-2 border-zinc-300 border-t-zinc-600 dark:border-zinc-600 dark:border-t-zinc-300 rounded-full animate-spin" />
      </div>
    );
  }

  if (chartType === "bar") {
    return (
      <div className="w-full h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={chartMargin}>
            {commonAxisProps.grid}
            {commonAxisProps.xAxis}
            {commonAxisProps.yAxis}
            {commonAxisProps.tooltip}
            {commonAxisProps.legend}
            {series.map((s, idx) => (
              <Bar
                key={s.name}
                dataKey={s.name}
                fill={CHART_COLORS[idx % CHART_COLORS.length]}
                radius={[2, 2, 0, 0]}
                maxBarSize={32}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (chartType === "area") {
    return (
      <div className="w-full h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={chartMargin}>
            <defs>
              {series.map((s, idx) => (
                <linearGradient
                  key={s.name}
                  id={`gradient-${idx}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor={CHART_COLORS[idx % CHART_COLORS.length]}
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="95%"
                    stopColor={CHART_COLORS[idx % CHART_COLORS.length]}
                    stopOpacity={0}
                  />
                </linearGradient>
              ))}
            </defs>
            {commonAxisProps.grid}
            {commonAxisProps.xAxis}
            {commonAxisProps.yAxis}
            {commonAxisProps.tooltip}
            {commonAxisProps.legend}
            {series.map((s, idx) => (
              <Area
                key={s.name}
                type="monotone"
                dataKey={s.name}
                stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                strokeWidth={2}
                fill={`url(#gradient-${idx})`}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Default: line chart
  return (
    <div className="w-full h-[360px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={chartMargin}>
          {commonAxisProps.grid}
          {commonAxisProps.xAxis}
          {commonAxisProps.yAxis}
          {commonAxisProps.tooltip}
          {commonAxisProps.legend}
          {series.map((s, idx) => (
            <Line
              key={s.name}
              type="monotone"
              dataKey={s.name}
              stroke={CHART_COLORS[idx % CHART_COLORS.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
