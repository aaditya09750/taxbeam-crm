"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib";
import type { DashboardOverviewData } from "@/types";
import { Icon } from "@/components/ui";

function getHealthBandLabel(score: number): string {
  if (score >= 75) return "Strong";
  if (score >= 55) return "Healthy";
  if (score >= 35) return "Moderate";
  return "At Risk";
}

export function PipelineHealthCard({ summary }: { summary: DashboardOverviewData }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [simulatedScore, setSimulatedScore] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const liveScore = summary.pipelineHealthScore;
  const activeScore = simulatedScore ?? liveScore;
  const isSimulated = simulatedScore !== null && simulatedScore !== liveScore;
  const label = getHealthBandLabel(activeScore);

  // Mirrors reportServerService formula: clamp(round(48 + 0.35*connect + 0.45*conv - min(24, overdue*8)), 18, 98)
  const scoreWithoutOverdue = Math.round(48 + summary.connectedCallRate * 0.35 + summary.conversionRate * 0.45);
  const scoreDelta = activeScore - liveScore;
  const targetConnectGoal =
    activeScore <= scoreWithoutOverdue
      ? summary.connectedCallRate
      : Math.min(100, Math.ceil((activeScore - 48 - summary.conversionRate * 0.45) / 0.35));
  const maxOverdueBudget =
    activeScore <= scoreWithoutOverdue ? Math.max(0, Math.floor((scoreWithoutOverdue - activeScore) / 8)) : 0;

  const updateScoreFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const next = Math.round(ratio * 100);
    setSimulatedScore(next === liveScore ? null : next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let delta = 0;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") delta = e.shiftKey ? 5 : 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") delta = e.shiftKey ? -5 : -1;
    else if (e.key === "PageUp") delta = 10;
    else if (e.key === "PageDown") delta = -10;
    else if (e.key === "Home" || e.key === "Escape") {
      e.preventDefault();
      setSimulatedScore(null);
      return;
    } else return;

    e.preventDefault();
    const next = Math.max(0, Math.min(100, activeScore + delta));
    setSimulatedScore(next === liveScore ? null : next);
  };

  return (
    <section
      aria-label="Pipeline conversion health index"
      className="flex flex-col justify-between rounded-[26px] border border-line/90 bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] min-w-0"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-normal text-ink truncate">Pipeline health</h2>
        <div className="flex items-center gap-1.5 shrink-0">
          <p className="text-xs text-muted tabular-metrics">
            {isSimulated ? "Target: " : "Now: "}
            <strong className="font-medium text-ink">
              {label} {activeScore}
            </strong>
          </p>
          {isSimulated && (
            <button
              type="button"
              onClick={() => setSimulatedScore(null)}
              aria-label="Reset pipeline health slider to live score"
              className="grid size-5 place-items-center rounded-full bg-surface-muted text-muted hover:bg-lime-tint hover:text-ink transition-colors"
            >
              <Icon name="rotate-ccw" size={11} />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Draggable Pastel-to-Mint Spectrum Index Bar */}
      <div className="my-5 px-1">
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label="Interactive pipeline health simulator slider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={activeScore}
          onKeyDown={handleKeyDown}
          onDoubleClick={() => setSimulatedScore(null)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setIsDragging(true);
            updateScoreFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!isDragging) return;
            updateScoreFromClientX(e.clientX);
          }}
          onPointerUp={() => setIsDragging(false)}
          onPointerCancel={() => setIsDragging(false)}
          className="relative h-3.5 w-full select-none touch-none cursor-grab active:cursor-grabbing rounded-full border border-line/60 bg-[linear-gradient(90deg,#f69d88_0%,#ecc972_32%,#d2ee39_62%,#86c87d_84%,#4f9a68_100%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-ring"
        >
          <span
            aria-hidden="true"
            style={{ left: `calc(${Math.max(4, Math.min(96, activeScore))}% - 12px)` }}
            className={cn(
              "absolute top-1/2 -translate-y-1/2 size-6 rounded-full border-2 border-surface bg-[#dcf097] shadow-[0_0_0_2px_rgba(167,187,89,0.55)]",
              isDragging
                ? "scale-110 ring-4 ring-lime/40 transition-none"
                : "transition-all duration-300 hover:scale-105",
            )}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-subtle tabular-metrics select-none">
          <span>0</span>
          <span>25</span>
          <span>50</span>
          <span>75</span>
          <span>100</span>
        </div>
      </div>

      {/* Bottom Clean Capsule Summary (Live vs Target Explorer Levers) */}
      <div className="flex items-center justify-between gap-2 rounded-full bg-surface-muted/85 px-4 py-2.5 text-[11.5px] text-muted tabular-metrics">
        {isSimulated ? (
          <>
            <span>
              Delta:{" "}
              <strong className={cn("font-medium", scoreDelta >= 0 ? "text-positive" : "text-coral")}>
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta}
              </strong>
            </span>
            <span>
              Connect: <strong className="font-medium text-ink">{targetConnectGoal}%</strong>
            </span>
            <span>
              Max Overdue:{" "}
              <strong className="font-medium text-ink">{maxOverdueBudget >= 3 ? "3+" : maxOverdueBudget}</strong>
            </span>
          </>
        ) : (
          <>
            <span>
              New: <strong className="font-medium text-ink">{summary.newLeadsToday}</strong>
            </span>
            <span>
              Tasks: <strong className="font-medium text-ink">{summary.pendingTasks}</strong>
            </span>
            <span>
              Overdue: <strong className="font-medium text-coral">{summary.overdueFollowUps}</strong>
            </span>
          </>
        )}
      </div>
    </section>
  );
}
