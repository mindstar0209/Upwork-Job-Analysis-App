"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList,
} from "recharts";
import { ChartTooltip } from "./chart-card";
import { CHART_COLORS } from "@/lib/constants";
import { formatById, type FormatId } from "@/lib/format";

const axisTick = { fill: "var(--muted-foreground)", fontSize: 11 };
const gridStroke = "color-mix(in srgb, var(--muted-foreground) 16%, transparent)";

const fmt = (id?: FormatId) =>
  id ? (v: number) => formatById(v, id) : undefined;

/* ---------------- vertical bars (histogram / grouped) ---------------- */
export function BarSeriesChart({
  data,
  xKey,
  bars,
  height = 240,
  format,
  yFormat,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  bars: { key: string; name: string; color: string }[];
  height?: number;
  format?: FormatId;
  yFormat?: FormatId;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
        <defs>
          {bars.map((b) => (
            <linearGradient
              key={b.key}
              id={`grad-${b.key}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={b.color} stopOpacity={0.95} />
              <stop offset="100%" stopColor={b.color} stopOpacity={0.55} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          interval={0}
        />
        <YAxis
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={fmt(yFormat)}
        />
        <Tooltip
          cursor={{ fill: "var(--primary-soft)" }}
          content={<ChartTooltip valueFormatter={fmt(format)} />}
        />
        {bars.map((b) => (
          <Bar
            key={b.key}
            dataKey={b.key}
            name={b.name}
            fill={`url(#grad-${b.key})`}
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
            animationDuration={900}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ---------------- horizontal bars (ranked) ---------------- */
export function HBarChart({
  data,
  categoryKey,
  valueKey,
  color = "var(--chart-1)",
  height = 300,
  format,
  colorful = false,
}: {
  data: Record<string, unknown>[];
  categoryKey: string;
  valueKey: string;
  color?: string;
  height?: number;
  format?: FormatId;
  colorful?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
      >
        <defs>
          <linearGradient id="hbar" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity={0.6} />
            <stop offset="100%" stopColor={color} stopOpacity={1} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke={gridStroke}
          horizontal={false}
        />
        <XAxis type="number" tick={axisTick} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey={categoryKey}
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          width={110}
        />
        <Tooltip
          cursor={{ fill: "var(--primary-soft)" }}
          content={<ChartTooltip valueFormatter={fmt(format)} />}
        />
        <Bar
          dataKey={valueKey}
          radius={[0, 6, 6, 0]}
          maxBarSize={26}
          animationDuration={900}
          fill={colorful ? undefined : "url(#hbar)"}
        >
          {colorful &&
            data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/* ---------------- area trend ---------------- */
export function AreaTrendChart({
  data,
  xKey,
  valueKey,
  color = "var(--chart-1)",
  height = 240,
  format,
  yFormat,
}: {
  data: Record<string, unknown>[];
  xKey: string;
  valueKey: string;
  color?: string;
  height?: number;
  format?: FormatId;
  yFormat?: FormatId;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={false} />
        <YAxis
          tick={axisTick}
          tickLine={false}
          axisLine={false}
          width={44}
          tickFormatter={fmt(yFormat)}
        />
        <Tooltip content={<ChartTooltip valueFormatter={fmt(format)} />} />
        <Area
          type="monotone"
          dataKey={valueKey}
          stroke={color}
          strokeWidth={2.5}
          fill="url(#areaFill)"
          dot={{ r: 3, fill: color, strokeWidth: 0 }}
          activeDot={{ r: 5 }}
          animationDuration={1100}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ---------------- donut ---------------- */
export function DonutChart({
  data,
  height = 240,
  colors = CHART_COLORS,
  format,
  centerLabel,
  centerValue,
}: {
  data: { name: string; value: number }[];
  height?: number;
  colors?: string[];
  format?: FormatId;
  centerLabel?: string;
  centerValue?: string;
}) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Tooltip content={<ChartTooltip valueFormatter={fmt(format)} />} />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="62%"
            outerRadius="88%"
            paddingAngle={2}
            stroke="var(--card)"
            strokeWidth={2}
            animationDuration={900}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      {(centerLabel || centerValue) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums">{centerValue}</span>
          <span className="text-xs text-muted-foreground">{centerLabel}</span>
        </div>
      )}
    </div>
  );
}

export function DonutLegend({
  data,
  colors = CHART_COLORS,
  total,
}: {
  data: { name: string; value: number }[];
  colors?: string[];
  total?: number;
}) {
  const sum = total ?? data.reduce((s, d) => s + d.value, 0);
  return (
    <ul className="mt-2 flex flex-col gap-1.5">
      {data.map((d, i) => (
        <li key={d.name} className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 text-muted-foreground">
            <span
              className="size-2.5 rounded-full"
              style={{ background: colors[i % colors.length] }}
            />
            {d.name}
          </span>
          <span className="font-medium tabular-nums">
            {d.value}
            <span className="ml-1 text-muted-foreground">
              ({sum ? Math.round((d.value / sum) * 100) : 0}%)
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------------- radial gauge (single %) ---------------- */
export function RadialGauge({
  value,
  height = 200,
  label,
  color = "var(--chart-1)",
}: {
  value: number;
  height?: number;
  label?: string;
  color?: string;
}) {
  const data = [{ name: label ?? "value", value: Math.round(value) }];
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <RadialBarChart
          innerRadius="72%"
          outerRadius="100%"
          data={data}
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis
            type="number"
            domain={[0, 100]}
            angleAxisId={0}
            tick={false}
          />
          <RadialBar
            background={{ fill: "var(--muted)" }}
            dataKey="value"
            cornerRadius={999}
            fill={color}
            angleAxisId={0}
            animationDuration={1100}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular-nums">
          {Math.round(value)}%
        </span>
        {label && (
          <span className="text-xs text-muted-foreground">{label}</span>
        )}
      </div>
    </div>
  );
}

export { LabelList };
