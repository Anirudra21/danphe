import type { LucideIcon } from "lucide-react";
import { Minus, TrendingDown, TrendingUp, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface KpiDelta {
  /** Percentage change vs the previous 30-day window, rounded to 1 decimal. */
  percent: number;
  /** Previous-window count (0 when there was no activity). */
  previous: number;
  /** Current-window count. */
  current: number;
}

/**
 * Renders the trend line of a KPI card: percentage change vs the previous
 * 30-day window with an arrow icon, or a muted placeholder when nothing
 * changed and nothing was recorded before.
 */
function DeltaPill({ delta }: { delta: KpiDelta }) {
  const { current, previous, percent } = delta;

  if (current === 0 && previous === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="h-3.5 w-3.5" aria-hidden />
        No activity
      </span>
    );
  }

  if (previous === 0 && current > 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        New
      </span>
    );
  }

  if (percent === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="h-3.5 w-3.5" aria-hidden />
        0%
      </span>
    );
  }

  const positive = percent > 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium",
        positive
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-red-600 dark:text-red-400"
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {positive ? "+" : ""}
      {percent}%
    </span>
  );
}

/** Compact statistic card used by the dashboard KPI row. */
export function KpiCard({
  icon: Icon,
  label,
  value,
  delta,
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  delta: KpiDelta;
  /** Small caption under the trend, e.g. the comparison window. */
  hint?: string;
}) {
  return (
    <Card className="admin-card-glow gap-0 py-4" aria-label={`${label}: ${value}`}>
      <CardContent className="px-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        </div>
        <p className="mt-2 font-heading text-2xl font-bold tabular-nums text-foreground md:text-3xl">
          {value.toLocaleString()}
        </p>
        <div className="mt-1.5 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1">
          <DeltaPill delta={delta} />
          {hint ? <span className="truncate text-[11px] text-muted-foreground/80">{hint}</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}
