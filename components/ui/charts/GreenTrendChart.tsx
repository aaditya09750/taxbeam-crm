"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface TrendPoint {
  day?: string;
  label?: string;
  calls: number;
  connected: number;
}

interface ChartPayloadItem {
  payload?: TrendPoint;
}

function GreenTooltip({ active, payload }: { active?: boolean; payload?: ChartPayloadItem[] }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const title = row.label ?? row.day ?? "";
  const rate = row.calls > 0 ? Math.round((row.connected / row.calls) * 100) : 0;

  return (
    <div className="rounded-[16px] border border-line-strong bg-surface p-3 shadow-[var(--shadow-float)] text-xs space-y-1">
      <p className="font-medium text-ink">{title}</p>
      <p className="text-muted tabular-metrics">
        Total: <strong className="text-ink">{row.calls}</strong> • Connected:{" "}
        <strong className="text-positive">{row.connected}</strong> ({rate}%)
      </p>
    </div>
  );
}

export function GreenTrendChart({ data }: { data: TrendPoint[] }) {
  const normalized = data.map((item) => ({
    ...item,
    xLabel: item.label ?? item.day ?? "",
  }));

  return (
    <div className="h-60 sm:h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={normalized} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="tbLimeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#D2EE39" stopOpacity={0.65} />
              <stop offset="95%" stopColor="#D2EE39" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="tbPositiveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#15803D" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#15803D" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#E2E7D7" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="xLabel" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#68705B" }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#68705B" }} allowDecimals={false} />
          <Tooltip content={<GreenTooltip />} />
          <Area
            type="monotone"
            dataKey="calls"
            name="Total Calls"
            stroke="#1B3B2B"
            strokeWidth={2.25}
            fillOpacity={1}
            fill="url(#tbLimeFill)"
            activeDot={{ r: 5, fill: "#D2EE39", stroke: "#1B3B2B", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="connected"
            name="Connected"
            stroke="#15803D"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#tbPositiveFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
