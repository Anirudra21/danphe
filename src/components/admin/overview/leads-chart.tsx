"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface LeadsPoint {
  /** ISO day, e.g. "2025-01-01" */
  day: string;
  demos: number;
  contacts: number;
  subscribers: number;
}

const SERIES = [
  { key: "demos", label: "Demo requests", color: "#0d9488" },
  { key: "contacts", label: "Contact messages", color: "#0c4a6e" },
  { key: "subscribers", label: "Subscribers", color: "#f59e0b" },
] as const;

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
  color: "var(--card-foreground)",
  boxShadow: "0 4px 12px rgba(2, 6, 23, 0.08)",
} as const;

function formatDay(value: unknown): string {
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  // Day keys are UTC dates, so format in UTC to avoid off-by-one shifts.
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** Daily lead volume for the last 30 days (three series). */
export function LeadsChart({ data }: { data: LeadsPoint[] }) {
  const total = data.reduce(
    (sum, p) => sum + p.demos + p.contacts + p.subscribers,
    0
  );

  return (
    <Card aria-label="Leads over time chart">
      <CardHeader>
        <CardTitle className="font-heading text-base">Leads over time</CardTitle>
        <CardDescription>Last 30 days</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="flex h-[280px] flex-col items-center justify-center gap-1 text-center sm:h-[320px]">
            <p className="text-sm font-medium text-foreground">No leads yet</p>
            <p className="text-xs text-muted-foreground">
              New demo requests, messages and subscribers will appear here.
            </p>
          </div>
        ) : (
          <div className="h-[280px] w-full sm:h-[320px]" role="img" aria-label="Line chart of daily demo requests, contact messages and newsletter subscribers over the last 30 days">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tickFormatter={formatDay}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  stroke="var(--border)"
                  minTickGap={28}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  stroke="var(--border)"
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: "var(--muted-foreground)", marginBottom: 4 }}
                  labelFormatter={formatDay}
                  cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, color: "var(--muted-foreground)", paddingTop: 8 }}
                  iconType="plainline"
                />
                {SERIES.map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
