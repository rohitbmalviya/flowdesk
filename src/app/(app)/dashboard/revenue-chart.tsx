"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { RevenueSeriesPoint } from "@/lib/actions/dashboard";

interface RevenueChartProps {
  data: RevenueSeriesPoint[];
}

function formatAxis(paise: number): string {
  if (paise === 0) return "₹0";
  const rupees = paise / 100;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(1)}L`;
  if (rupees >= 1000) return `₹${(rupees / 1000).toFixed(0)}K`;
  return `₹${rupees}`;
}

function formatTooltip(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function RevenueChart({ data }: RevenueChartProps) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart
        data={data}
        margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
        barSize={28}
      >
        <defs>
          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.53 0.17 148)" stopOpacity={1} />
            <stop offset="100%" stopColor="oklch(0.53 0.17 148)" stopOpacity={0.6} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="oklch(0.91 0.010 148)"
          vertical={false}
        />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: "oklch(0.48 0.016 150)" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "oklch(0.48 0.016 150)" }}
          tickLine={false}
          axisLine={false}
          tickFormatter={formatAxis}
          width={52}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "white",
            border: "1px solid oklch(0.91 0.010 148)",
            borderRadius: "6px",
            fontSize: "12px",
            boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
          }}
          formatter={(value) => [formatTooltip(Number(value)), "Won"]}
          cursor={{ fill: "oklch(0.96 0.006 148)" }}
        />
        <Bar
          dataKey="valuePaise"
          fill="url(#barGradient)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
