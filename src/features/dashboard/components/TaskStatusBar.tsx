import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
} from "recharts";
import { cn } from "@/lib/utils";

/* ────────────────────────────────────────────
   Status config — labels & CSS variable indices
   ──────────────────────────────────────────── */

const STATUS_ORDER = ["TODO", "IN_PROGRESS", "DONE", "CANCELLED"] as const;

const STATUS_LABELS: Record<string, string> = {
  TODO: "Todo",
  IN_PROGRESS: "In Progress",
  DONE: "Done",
  CANCELLED: "Cancelled",
};

const STATUS_COLORS: Record<string, string> = {
  TODO: "#94a3b8",
  IN_PROGRESS: "#60a5fa",
  DONE: "#34d399",
  CANCELLED: "#a1a1aa",
};

// Each status maps to a chart-N CSS variable (1-indexed).
const STATUS_CHART_INDEX: Record<string, number> = {
  TODO: 3,
  IN_PROGRESS: 4,
  DONE: 2,
  CANCELLED: 5,
};

/* ────────────────────────────────────────────
   Resolve chart CSS variables from computed styles.
   ──────────────────────────────────────────── */

function resolveChartColors(): Record<string, string> {
  const colors: Record<string, string> = { ...STATUS_COLORS };
  if (typeof document === "undefined") return colors;

  const root = getComputedStyle(document.documentElement);
  for (const status of STATUS_ORDER) {
    const idx = STATUS_CHART_INDEX[status];
    const val = root.getPropertyValue(`--chart-${idx}`).trim();
    if (val) colors[status] = val;
  }
  return colors;
}

/* ────────────────────────────────────────────
   Props
   ──────────────────────────────────────────── */

interface TaskStatusBarProps {
  /** Task counts keyed by status, e.g. { TODO: 5, IN_PROGRESS: 3, DONE: 10 } */
  taskCounts: Record<string, number>;
  className?: string;
}

/* ────────────────────────────────────────────
   Custom tooltip
   ──────────────────────────────────────────── */

function CustomTooltip({
  active,
  payload,
  total,
}: Partial<TooltipContentProps<number, string>> & { total: number }) {
  if (!active || !payload?.length) return null;

  const entry = payload[0];
  const value = Number(entry.value ?? 0);
  const pct = total > 0 ? ((value / total) * 100).toFixed(1) : "0";

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-sm shadow-sm">
      <p className="font-medium">{entry.payload?.name}</p>
      <p className="text-muted-foreground text-xs tabular-nums">
        {value} task{value === 1 ? "" : "s"} ({pct}%)
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────
   Component
   ──────────────────────────────────────────── */

export function TaskStatusBar({
  taskCounts,
  className,
}: TaskStatusBarProps) {
  const [resolvedColors, setResolvedColors] =
    useState<Record<string, string>>(resolveChartColors);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setResolvedColors(resolveChartColors());
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // Build chart data — each status becomes a bar.
  const data = STATUS_ORDER.filter(
    (key) => (taskCounts[key] ?? 0) > 0,
  ).map((key) => ({
    name: STATUS_LABELS[key] || key,
    status: key,
    value: taskCounts[key] ?? 0,
    color: resolvedColors[key] || STATUS_COLORS[key],
  }));

  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) return null;

  return (
    <div className={cn("w-full", className)}>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={data}
          margin={{ top: 0, right: 0, bottom: 0, left: -12 }}
          barCategoryGap="20%"
        >
          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "currentColor" }}
            className="text-muted-foreground"
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "currentColor" }}
            className="text-muted-foreground"
            allowDecimals={false}
          />
          <Tooltip
            content={<CustomTooltip total={total} />}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
            wrapperStyle={{ outline: "none" }}
          />
          <Bar
            dataKey="value"
            radius={[4, 4, 0, 0]}
            animationBegin={150}
            animationDuration={600}
            animationEasing="ease-out"
          >
            {data.map((entry) => (
              <Cell key={entry.status} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
        {data.map((entry) => (
          <div
            key={entry.status}
            className="flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span>{entry.name}</span>
            <span className="font-medium tabular-nums text-foreground">
              {entry.value}
            </span>
          </div>
        ))}
        <div className="text-xs text-muted-foreground/60 tabular-nums">
          {total} total
        </div>
      </div>
    </div>
  );
}
