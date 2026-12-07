"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type { DashboardOverviewData } from "@/types";

export function CallActivityCard({ weeklyCallTrend }: { weeklyCallTrend: DashboardOverviewData["weeklyCallTrend"] }) {
  return (
    <section className="rounded-[24px] sm:rounded-[28px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] min-w-0">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-medium text-ink">Calling Activity Trend</h2>
          <p className="text-xs text-muted">Zoom Phone &amp; RingCentral outbound vs. connected calls</p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-lime-ring/50 bg-lime-tint px-3 py-1 text-xs font-medium text-forest">
          <span className="size-1.5 rounded-full bg-lime border border-forest/30" />
          Last 6 Days
        </span>
      </div>

      <div className="mt-4 h-56 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={weeklyCallTrend} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="tbLimeArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D2EE39" stopOpacity={0.65} />
                <stop offset="100%" stopColor="#D2EE39" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#68705B", fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                borderRadius: "16px",
                borderColor: "#CDD5BE",
                backgroundColor: "#FFFFFF",
                fontSize: "12px",
              }}
            />
            <Area
              type="monotone"
              dataKey="calls"
              name="Total Calls"
              stroke="#1B3B2B"
              strokeWidth={2}
              fill="url(#tbLimeArea)"
            />
            <Area
              type="monotone"
              dataKey="connected"
              name="Connected"
              stroke="#15803D"
              strokeWidth={1.75}
              fillOpacity={0}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
