import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A compact stat card for the dashboard summary row.
 *
 * Renders an icon, a numeric value, and a label in a clean
 * card container. Designed to sit inside a flex/grid row.
 */
export function StatCard({
  icon,
  value,
  label,
  className,
}: {
  icon: ReactNode;
  value: string | number;
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-1 items-center gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 min-w-0 transition-shadow duration-200 hover:ring-foreground/20 lg:p-5 lg:gap-4",
        className,
      )}
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xl font-semibold tracking-tight lg:text-2xl">{value}</p>
        <p className="text-muted-foreground text-xs leading-relaxed lg:text-sm">{label}</p>
      </div>
    </div>
  );
}
