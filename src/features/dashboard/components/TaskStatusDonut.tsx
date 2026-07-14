import { useState, useEffect } from "react";
import {
  PieChart,
  Pie,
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

// Each status maps to a chart-N CSS variable (1-indexed).
const STATUS_CHART_INDEX: Record<string, number> = {
  TODO: 3,
  IN_PROGRESS: 4,
  DONE: 2,
  CANCELLED: 5,
};

/** Fallback hex colors used when CSS variables can't be resolved. */
const FALLBACK_COLORS: Record<string, string> = {
  TODO: "#94a3b8",
  IN_PROGRESS: "#60a5fa",
  DONE: "#34d399",
  CANCELLED: "#a1a1aa",
};

/* ────────────────────────────────────────────
   Resolve chart CSS variables from computed styles.
   ──────────────────────────────────────────── */

function resolveChartColors(): Record<string, string> {
  const colors: Record<string, string> = { ...FALLBACK_COLORS };

  if (typeof document === "undefined") return colors;

  const root = getComputedStyle(document.documentElement);

  for (const status of STATUS_ORDER) {
    const idx = STATUS_CHART_INDEX[status];
    const val = root.getPropertyValue(`--chart-${idx}`).trim();
    if (val) {
      colors[status] = val;
    }
  }

  return colors;
}

/* ────────────────────────────────────────────
   Props
   ──────────────────────────────────────────── */

interface TaskStatusDonutProps {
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
      <p className="font-medium">{entry.name}</p>
      <p className="text-muted-foreground text-xs tabular-nums">
        {value} task{value === 1 ? "" : "s"} ({pct}%)
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────
   Component
   ──────────────────────────────────────────── */

export function TaskStatusDonut({
  taskCounts,
  className,
}: TaskStatusDonutProps) {
  // Resolve CSS chart colors on mount and whenever the <html> class
  // attribute changes (theme toggle). Uses a MutationObserver so
  // it works without ThemeProvider context.
  const [resolvedColors, setResolvedColors] = useState<
    Record<string, string>
  >(resolveChartColors);

  useEffect(() => {
    // Watch the <html> class attribute for theme changes (dark/light).
    const observer = new MutationObserver(() => {
      setResolvedColors(resolveChartColors());
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // Build chart data — only statuses with at least 1 task.
  const data = STATUS_ORDER.filter(
    (key) => (taskCounts[key] ?? 0) > 0,
  ).map((key) => ({
    name: STATUS_LABELS[key] || key,
    value: taskCounts[key] ?? 0,
    color: resolvedColors[key] || FALLBACK_COLORS[key],
  }));

  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) return null;

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-center">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={3}
              dataKey="value"
              strokeWidth={0}
              animationBegin={150}
              animationDuration={600}
              animationEasing="ease-out"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={<CustomTooltip total={total} />}
              wrapperStyle={{ outline: "none" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {data.map((entry) => (
          <div
            key={entry.name}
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
