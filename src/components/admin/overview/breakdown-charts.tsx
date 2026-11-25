"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface CountryDatum {
  country: string;
  count: number;
}

export interface HospitalTypeDatum {
  type: string;
  count: number;
}

const PIE_COLORS = [
  "#0d9488",
  "#0c4a6e",
  "#f59e0b",
  "#14b8a6",
  "#94a3b8",
  "#d97706",
  "#115e59",
  "#cbd5e1",
];

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  fontSize: 12,
  color: "var(--card-foreground)",
  boxShadow: "0 4px 12px rgba(2, 6, 23, 0.08)",
} as const;

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[260px] items-center justify-center px-4 text-center">
      <p className="text-xs text-muted-foreground">{message}</p>
    </div>
  );
}

/** Horizontal bar chart of demo requests grouped by country (top 8). */
function LeadsByCountry({ data }: { data: CountryDatum[] }) {
  return (
    <Card aria-label="Leads by country chart">
      <CardHeader>
        <CardTitle className="font-heading text-base">Leads by country</CardTitle>
        <CardDescription>Top demo request sources</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <ChartEmpty message="No demo requests recorded yet." />
        ) : (
          <div className="h-[260px] w-full" role="img" aria-label="Horizontal bar chart of demo requests by country">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  stroke="var(--border)"
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="country"
                  width={104}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  stroke="var(--border)"
                  tickLine={false}
                  tickFormatter={(value: unknown) => {
                    const label = String(value);
                    return label.length > 14 ? `${label.slice(0, 13)}…` : label;
                  }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: "var(--muted-foreground)" }}
                  cursor={{ fill: "var(--muted)", opacity: 0.6 }}
                  formatter={(value: unknown) => [Number(value), "Demo requests"]}
                />
                <Bar dataKey="count" name="Demo requests" fill="#0d9488" radius={[0, 4, 4, 0]} barSize={18} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Donut chart of demo requests grouped by hospital type. */
function ByHospitalType({ data }: { data: HospitalTypeDatum[] }) {
  return (
    <Card aria-label="Leads by hospital type chart">
      <CardHeader>
        <CardTitle className="font-heading text-base">By hospital type</CardTitle>
        <CardDescription>Demo requests by institution type</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <ChartEmpty message="No demo requests with a hospital type yet." />
        ) : (
          <div className="h-[260px] w-full" role="img" aria-label="Donut chart of demo requests by hospital type">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="type"
                  innerRadius="52%"
                  outerRadius="78%"
                  paddingAngle={2}
                  strokeWidth={0}
                  isAnimationActive={false}
                >
                  {data.map((entry, index) => (
                    <Cell key={entry.type} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: unknown, name: unknown) => [Number(value), String(name)]}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11, color: "var(--muted-foreground)" }}
                  iconType="circle"
                  iconSize={8}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Responsive pair of breakdown charts: side-by-side on lg, stacked below. */
export function BreakdownCharts({
  countryData,
  hospitalData,
}: {
  countryData: CountryDatum[];
  hospitalData: HospitalTypeDatum[];
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <LeadsByCountry data={countryData} />
      <ByHospitalType data={hospitalData} />
    </div>
  );
}
