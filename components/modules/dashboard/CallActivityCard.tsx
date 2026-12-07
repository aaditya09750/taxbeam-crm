"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CallTrendPeriod, CallTrendPoint, DashboardOverviewData } from "@/types";
import { SegmentTabs } from "@/components/ui";

interface CallActivityCardProps {
  callTrendsByPeriod: DashboardOverviewData["callTrendsByPeriod"];
  connectedCallRate?: number;
}

interface CustomTooltipPayload {
  value?: number;
  dataKey?: string;
  payload?: CallTrendPoint;
}

interface CallTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayload[];
  label?: string;
}

function CallChartTooltip({ active, payload, label }: CallTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  const missed = Math.max(0, point.calls - point.connected);
  const rate = point.calls > 0 ? Math.round((point.connected / point.calls) * 100) : 0;

  return (
    <div className="rounded-[16px] border border-line-strong bg-surface p-3 shadow-[var(--shadow-float)] space-y-1.5 min-w-[155px]">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-1.5">
        <span className="text-xs font-medium text-ink">{label}</span>
        <span className="rounded-full bg-lime-tint px-2 py-0.5 text-[10px] font-semibold text-forest tabular-metrics">
          {rate}% rate
        </span>
      </div>
      <div className="space-y-1 text-xs tabular-metrics">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="size-2 rounded-full bg-forest" />
            Total Calls
          </span>
          <span className="font-semibold text-ink">{point.calls}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="size-2 rounded-full bg-positive" />
            Connected
          </span>
          <span className="font-semibold text-positive">{point.connected}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted">
            <span className="size-2 rounded-full bg-danger/70" />
            Missed
          </span>
          <span className="font-medium text-danger">{missed}</span>
        </div>
      </div>
    </div>
  );
}

export function CallActivityCard({ callTrendsByPeriod, connectedCallRate = 0 }: CallActivityCardProps) {
  const [period, setPeriod] = useState<CallTrendPeriod>("7d");
  const series = callTrendsByPeriod[period] ?? callTrendsByPeriod["7d"];

  const stats = useMemo(() => {
    const totalCalls = series.reduce((sum, item) => sum + item.calls, 0);
    const totalConnected = series.reduce((sum, item) => sum + item.connected, 0);
    const rate = totalCalls > 0 ? Math.round((totalConnected / totalCalls) * 100) : connectedCallRate;
    const avgCalls = series.length > 0 ? Math.round(totalCalls / series.length) : 0;
    const peak = series.reduce<CallTrendPoint | null>(
      (best, cur) => (!best || cur.calls > best.calls ? cur : best),
      null,
    );
    return { totalCalls, totalConnected, rate, avgCalls, peak };
  }, [series, connectedCallRate]);

  return (
    <section className="rounded-[24px] sm:rounded-[28px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] flex flex-col justify-between min-w-0">
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-medium tracking-tight text-ink">Call Activity Pulse</h2>
            <p className="mt-0.5 text-xs text-muted">Zoom Phone &amp; RingCentral total vs. connected volume</p>
          </div>
          <SegmentTabs
            value={period}
            onChange={(next) => setPeriod(next as CallTrendPeriod)}
            options={[
              { value: "24h", label: "24h" },
              { value: "7d", label: "7d" },
              { value: "30d", label: "30d" },
            ]}
          />
        </div>

        {/* Inline call telemetry pills */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rounded-[16px] border border-line bg-canvas/70 px-3 py-2.5 min-w-0">
            <p className="text-[11px] text-muted truncate">Total Calls</p>
            <p className="mt-0.5 text-base sm:text-lg font-medium text-ink tabular-metrics">{stats.totalCalls}</p>
          </div>
          <div className="rounded-[16px] border border-positive/20 bg-positive-soft/35 px-3 py-2.5 min-w-0">
            <p className="text-[11px] text-positive truncate">Connected</p>
            <p className="mt-0.5 text-base sm:text-lg font-medium text-positive tabular-metrics">
              {stats.totalConnected}
            </p>
          </div>
          <div className="rounded-[16px] border border-lime-ring/50 bg-lime-tint/70 px-3 py-2.5 min-w-0">
            <p className="text-[11px] text-forest truncate">Connect Rate</p>
            <p className="mt-0.5 text-base sm:text-lg font-medium text-forest tabular-metrics">{stats.rate}%</p>
          </div>
        </div>
      </div>

      {/* Recharts Interactive Area Graph */}
      <div className="mt-4 h-56 sm:h-64 w-full min-w-0 rounded-[20px] border border-line/70 bg-gradient-to-b from-canvas/50 to-surface p-2 sm:p-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 12, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="tbPulseCalls" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D2EE39" stopOpacity={0.62} />
                <stop offset="95%" stopColor="#D2EE39" stopOpacity={0.04} />
              </linearGradient>
              <linearGradient id="tbPulseConnected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#15803D" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#15803D" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#E2E7D7" strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#68705B", fontSize: 11 }}
              dy={4}
            />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "#68705B", fontSize: 11 }} allowDecimals={false} />
            <ReferenceLine y={stats.avgCalls} stroke="#A7BB59" strokeDasharray="3 3" />
            <Tooltip content={<CallChartTooltip />} />
            <Area
              type="monotone"
              dataKey="calls"
              name="Total Calls"
              stroke="#1B3B2B"
              strokeWidth={2.25}
              fill="url(#tbPulseCalls)"
              activeDot={{ r: 5, fill: "#D2EE39", stroke: "#1B3B2B", strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="connected"
              name="Connected"
              stroke="#15803D"
              strokeWidth={2}
              fill="url(#tbPulseConnected)"
              activeDot={{ r: 4, fill: "#15803D", stroke: "#FFFFFF", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Legend + Peak summary */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-forest" />
            Total Calls
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-positive" />
            Connected
          </span>
        </div>
        {stats.peak && (
          <span className="text-[11px] font-medium text-forest tabular-metrics">
            Peak: {stats.peak.label} ({stats.peak.calls} calls)
          </span>
        )}
      </div>
    </section>
  );
}
