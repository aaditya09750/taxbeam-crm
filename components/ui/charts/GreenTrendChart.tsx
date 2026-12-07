"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

interface TrendPoint {
  day: string;
  calls: number;
  connected: number;
}

export function GreenTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="h-60 sm:h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="tbLimeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#D2EE39" stopOpacity={0.65} />
              <stop offset="95%" stopColor="#D2EE39" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#68705B" }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#68705B" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #CDD5BE",
              borderRadius: "16px",
              boxShadow: "0 12px 30px -12px rgba(21,24,11,0.18)",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="calls"
            name="Total Calls"
            stroke="#1B3B2B"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#tbLimeFill)"
          />
          <Area type="monotone" dataKey="connected" name="Connected" stroke="#56BB8E" strokeWidth={2} fillOpacity={0} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
