"use client";

import { useId } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { buildSplitWavePath } from "@/lib";
import type { StageDistributionItem } from "@/types";
import { Icon } from "@/components/ui";

interface StageSplitMiniCardProps {
  items: StageDistributionItem[];
  totalLeads: number;
}

export function StageSplitMiniCard({ items, totalLeads }: StageSplitMiniCardProps) {
  const uid = useId().replace(/:/g, "");
  const safeTotal = Math.max(1, totalLeads);

  const positiveCount = items
    .filter((s) => !/lost/i.test(s.stageName) && s.tone !== "danger")
    .reduce((sum, s) => sum + s.count, 0);
  const wonOrProposalCount = items
    .filter(
      (s) =>
        /qualified|proposal|converted|won/i.test(s.stageName) || ["forest", "warning", "positive"].includes(s.tone),
    )
    .reduce((sum, s) => sum + s.count, 0);

  const activePct = Math.round((wonOrProposalCount / safeTotal) * 100);
  const earlyOrLostPct = Math.max(0, 100 - activePct);
  const wavePath = buildSplitWavePath(positiveCount * 0.4 + 0.5);

  return (
    <Link
      href={APP_ROUTES.PIPELINE}
      aria-label="View full stage pipeline"
      className="group flex flex-col justify-between overflow-hidden rounded-[26px] border border-line/90 bg-surface pt-4 px-4 sm:pt-5 sm:px-5 shadow-[var(--shadow-card)] transition-colors hover:border-lime-ring/70 hover:bg-surface-hover/50 min-w-0"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-normal text-ink truncate">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime-tint text-olive-stroke">
            <Icon name="trending-up" size={13} />
          </span>
          <span className="truncate">Active vs Early Stage</span>
        </span>
        <Icon
          name="arrow-up-right"
          size={15}
          className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-olive-stroke shrink-0"
        />
      </div>

      {/* Smooth Mini Wave Curve */}
      <svg
        viewBox="0 0 316 96"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="-mx-5 mt-1 h-20 w-[calc(100%+2.5rem)]"
      >
        <defs>
          <linearGradient id={`${uid}-split-wave`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9EC626" />
            <stop offset="55%" stopColor="#D2EE39" />
            <stop offset="100%" stopColor="#E99194" />
          </linearGradient>
        </defs>
        <path d={wavePath} fill="none" stroke={`url(#${uid}-split-wave)`} strokeWidth="2" strokeLinecap="round" />
      </svg>

      {/* Bottom Proportional Split Blocks */}
      <div className="mt-1 grid grid-cols-[1.45fr_1fr] gap-1.5 items-end">
        <div>
          <strong className="block text-base sm:text-lg font-normal text-ink tabular-metrics">
            {activePct.toFixed(1)}%
          </strong>
          <span className="mt-1.5 block h-7 rounded-t-[10px] bg-gradient-to-b from-[#d2ee39] to-[#aac641]" />
        </div>
        <div>
          <strong className="block text-base sm:text-lg font-normal text-ink tabular-metrics">
            {earlyOrLostPct.toFixed(1)}%
          </strong>
          <span className="mt-1.5 block h-7 rounded-t-[10px] bg-gradient-to-b from-[#f49c9e] to-[#df898d]" />
        </div>
      </div>
    </Link>
  );
}
