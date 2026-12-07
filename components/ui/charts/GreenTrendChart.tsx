"use client";

import { useId } from "react";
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
    <div className="rounded-[18px] border border-line-strong/80 bg-surface/90 backdrop-blur-md p-3 shadow-[var(--shadow-float)] text-xs space-y-1">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-ink">{title}</span>
        <span className="rounded-full bg-lime-tint px-2 py-0.5 text-[10px] font-medium text-forest tabular-metrics">
          {rate}% rate
        </span>
      </div>
      <p className="text-muted tabular-metrics">
        Total: <strong className="font-medium text-ink">{row.calls}</strong> • Connected:{" "}
        <strong className="font-medium text-positive">{row.connected}</strong>
      </p>
    </div>
  );
}

export function GreenTrendChart({ data }: { data: TrendPoint[] }) {
  const uid = useId().replace(/:/g, "");
  const normalized = data.map((item) => ({
    ...item,
    xLabel: item.label ?? item.day ?? "",
  }));

  return (
    <div className="h-60 sm:h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={normalized} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={`${uid}-lime`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D2EE39" stopOpacity={0.58} />
              <stop offset="95%" stopColor="#D2EE39" stopOpacity={0.05} />
            </linearGradient>
            <linearGradient id={`${uid}-mint`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#56BB8E" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#56BB8E" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#EDF1E4" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="xLabel" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#68705B" }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#68705B" }} allowDecimals={false} />
          <Tooltip content={<GreenTooltip />} />
          <Area
            type="monotone"
            dataKey="calls"
            name="Total Calls"
            stroke="#84AD22"
            strokeWidth={2}
            fillOpacity={1}
            fill={`url(#${uid}-lime)`}
            activeDot={{ r: 5, fill: "#D2EE39", stroke: "#84AD22", strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="connected"
            name="Connected"
            stroke="#56BB8E"
            strokeWidth={1.75}
            fillOpacity={1}
            fill={`url(#${uid}-mint)`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
