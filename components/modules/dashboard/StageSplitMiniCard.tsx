"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { buildStageSplitWave, cn, formatCurrencyInr, type StageWavePoint } from "@/lib";
import type { StageDistributionItem } from "@/types";
import { Icon } from "@/components/ui";

interface StageSplitMiniCardProps {
  items: StageDistributionItem[];
  totalLeads: number;
}

type HoverTarget = { type: "wave"; point: StageWavePoint } | { type: "active" } | { type: "early" } | null;

export function StageSplitMiniCard({ items, totalLeads }: StageSplitMiniCardProps) {
  const uid = useId().replace(/:/g, "");
  const [hoverTarget, setHoverTarget] = useState<HoverTarget>(null);
  const safeTotal = Math.max(1, totalLeads);

  const activeItems = items.filter(
    (s) => /qualified|proposal|converted|won/i.test(s.stageName) || ["forest", "warning", "positive"].includes(s.tone),
  );
  const activeSet = new Set(activeItems.map((s) => s.stageId));
  const earlyOrLostItems = items.filter((s) => !activeSet.has(s.stageId));

  const wonOrProposalCount = activeItems.reduce((sum, s) => sum + s.count, 0);
  const activeValueInr = activeItems.reduce((sum, s) => sum + (s.valueInr ?? 0), 0);

  const earlyOrLostCount = earlyOrLostItems.reduce((sum, s) => sum + s.count, 0);
  const earlyValueInr = earlyOrLostItems.reduce((sum, s) => sum + (s.valueInr ?? 0), 0);

  const activePct = totalLeads > 0 ? Math.round((wonOrProposalCount / safeTotal) * 1000) / 10 : 0;
  const earlyOrLostPct = totalLeads > 0 ? Math.max(0, Math.round((100 - activePct) * 10) / 10) : 0;

  const wave = useMemo(() => buildStageSplitWave(items), [items]);

  const handleWavePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (wave.points.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = Math.max(0, Math.min(316, ((e.clientX - rect.left) / rect.width) * 316));
    let nearest = wave.points[0];
    let minDist = Math.abs(nearest.x - svgX);
    for (let i = 1; i < wave.points.length; i++) {
      const dist = Math.abs(wave.points[i].x - svgX);
      if (dist < minDist) {
        minDist = dist;
        nearest = wave.points[i];
      }
    }
    setHoverTarget({ type: "wave", point: nearest });
  };

  const waveBeaconPctX = hoverTarget?.type === "wave" ? (hoverTarget.point.x / 316) * 100 : 0;
  const waveBeaconPctY = hoverTarget?.type === "wave" ? (hoverTarget.point.y / 96) * 100 : 0;

  return (
    <section
      aria-label="Active versus early stage funnel distribution"
      onPointerLeave={() => setHoverTarget(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setHoverTarget(null);
        }
      }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-line/90 bg-surface pt-4 px-4 sm:pt-5 sm:px-5 shadow-[var(--shadow-card)] transition-colors hover:border-lime-ring/70 min-w-0"
    >
      <div onMouseEnter={() => setHoverTarget(null)} className="relative z-30 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-normal text-ink truncate">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime-tint text-olive-stroke">
            <Icon name="trending-up" size={13} />
          </span>
          <span className="truncate">Active vs Early Stage</span>
        </span>
        <Link
          href={APP_ROUTES.PIPELINE}
          aria-label="View full stage pipeline"
          className="grid size-7 place-items-center rounded-full text-muted transition-all hover:bg-lime-tint hover:text-olive-stroke shrink-0"
        >
          <Icon name="arrow-up-right" size={15} />
        </Link>
      </div>

      {/* Data-Driven Funnel Stage Curve */}
      <div className="relative -mx-5 mt-1 h-20 w-[calc(100%+2.5rem)]">
        <svg
          viewBox="0 0 316 96"
          preserveAspectRatio="none"
          aria-hidden="true"
          onPointerMove={handleWavePointer}
          onPointerDown={handleWavePointer}
          className="h-full w-full cursor-crosshair"
        >
          <defs>
            <linearGradient id={`${uid}-split-wave`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9EC626" />
              <stop offset="55%" stopColor="#D2EE39" />
              <stop offset="100%" stopColor="#E99194" />
            </linearGradient>
          </defs>
          <path d={wave.path} fill="none" stroke={`url(#${uid}-split-wave)`} strokeWidth="2.1" strokeLinecap="round" />
        </svg>

        {hoverTarget?.type === "wave" && (
          <div
            aria-hidden="true"
            style={{ left: `${waveBeaconPctX}%`, top: `${waveBeaconPctY}%` }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2"
          >
            <span className="grid size-6 place-items-center rounded-full bg-lime/35">
              <span className="size-3 rounded-full bg-lime border-2 border-surface shadow-xs" />
            </span>
          </div>
        )}
      </div>

      {/* Frosted Middle-Card-Style Hover Description (Strictly On Hover) */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-3 top-11 z-20 rounded-[18px] border border-line-strong/80 bg-[radial-gradient(ellipse_at_78%_95%,rgba(210,238,57,0.3),transparent_75%),rgba(255,255,255,0.93)] p-3 backdrop-blur-md shadow-[var(--shadow-float)] transition-all duration-150",
          hoverTarget ? "opacity-100 scale-100" : "opacity-0 scale-95",
        )}
      >
        {hoverTarget?.type === "wave" ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-muted truncate">
                {hoverTarget.point.stage.stageName} • {hoverTarget.point.stage.count} leads
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink tabular-metrics truncate">
                {totalLeads > 0 ? ((hoverTarget.point.stage.count / safeTotal) * 100).toFixed(1) : "0.0"}% •{" "}
                {formatCurrencyInr(hoverTarget.point.stage.valueInr ?? 0)}
              </p>
            </div>
            <Link
              href={APP_ROUTES.PIPELINE}
              aria-label="Open pipeline view"
              tabIndex={hoverTarget ? 0 : -1}
              className="pointer-events-auto grid size-8 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-xs hover:bg-lime-hover"
            >
              <Icon name="arrow-up-right" size={15} />
            </Link>
          </div>
        ) : hoverTarget?.type === "active" ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-muted truncate">
                Active Funnel • {wonOrProposalCount} leads ({formatCurrencyInr(activeValueInr)})
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink tabular-metrics truncate">
                {activePct.toFixed(1)}%{" "}
                <span className="text-[11px] font-normal text-muted">
                  ({activeItems.map((s) => `${s.stageName.slice(0, 4)} ${s.count}`).join(" · ") || "Qualified / Won"})
                </span>
              </p>
            </div>
            <Link
              href={APP_ROUTES.PIPELINE}
              aria-label="Open active funnel stages"
              tabIndex={hoverTarget ? 0 : -1}
              className="pointer-events-auto grid size-8 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-xs hover:bg-lime-hover"
            >
              <Icon name="arrow-up-right" size={15} />
            </Link>
          </div>
        ) : hoverTarget?.type === "early" ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-muted truncate">
                Early / At-Risk • {earlyOrLostCount} leads ({formatCurrencyInr(earlyValueInr)})
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink tabular-metrics truncate">
                {earlyOrLostPct.toFixed(1)}%{" "}
                <span className="text-[11px] font-normal text-muted">
                  (
                  {earlyOrLostItems.map((s) => `${s.stageName.slice(0, 4)} ${s.count}`).join(" · ") ||
                    "New / Contacted"}
                  )
                </span>
              </p>
            </div>
            <Link
              href={APP_ROUTES.LEADS}
              aria-label="Open early stage leads"
              tabIndex={hoverTarget ? 0 : -1}
              className="pointer-events-auto grid size-8 shrink-0 place-items-center rounded-full bg-lime text-ink shadow-xs hover:bg-lime-hover"
            >
              <Icon name="arrow-up-right" size={15} />
            </Link>
          </div>
        ) : null}
      </div>

      {/* Bottom Proportional Split Blocks */}
      <div className="mt-1 grid grid-cols-[1.45fr_1fr] gap-1.5 items-end">
        <div
          tabIndex={0}
          onMouseEnter={() => setHoverTarget({ type: "active" })}
          onFocus={() => setHoverTarget({ type: "active" })}
          onClick={() => setHoverTarget((prev) => (prev?.type === "active" ? null : { type: "active" }))}
          className="cursor-pointer focus-visible:outline-none"
        >
          <strong className="block text-base sm:text-lg font-normal text-ink tabular-metrics">
            {activePct.toFixed(1)}%
          </strong>
          <span className="mt-1.5 block h-7 rounded-t-[10px] bg-gradient-to-b from-[#d2ee39] to-[#aac641] transition-all hover:brightness-[0.98]" />
        </div>
        <div
          tabIndex={0}
          onMouseEnter={() => setHoverTarget({ type: "early" })}
          onFocus={() => setHoverTarget({ type: "early" })}
          onClick={() => setHoverTarget((prev) => (prev?.type === "early" ? null : { type: "early" }))}
          className="cursor-pointer focus-visible:outline-none"
        >
          <strong className="block text-base sm:text-lg font-normal text-ink tabular-metrics">
            {earlyOrLostPct.toFixed(1)}%
          </strong>
          <span className="mt-1.5 block h-7 rounded-t-[10px] bg-gradient-to-b from-[#f49c9e] to-[#df898d] transition-all hover:brightness-[0.98]" />
        </div>
      </div>
    </section>
  );
}
