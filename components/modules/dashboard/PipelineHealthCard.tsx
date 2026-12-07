import type { DashboardOverviewData } from "@/types";

export function PipelineHealthCard({ summary }: { summary: DashboardOverviewData }) {
  const score = summary.pipelineHealthScore;
  const label = score >= 75 ? "Strong" : score >= 55 ? "Healthy" : score >= 35 ? "Moderate" : "At Risk";

  return (
    <section
      aria-label="Pipeline conversion health index"
      className="flex flex-col justify-between rounded-[26px] border border-line/90 bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] min-w-0"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-normal text-ink truncate">Pipeline health</h2>
        <p className="text-xs text-muted shrink-0 tabular-metrics">
          Now:{" "}
          <strong className="font-medium text-ink">
            {label} {score}
          </strong>
        </p>
      </div>

      {/* Pastel-to-Mint Spectrum Index Bar */}
      <div className="my-5 px-1">
        <div className="relative h-3.5 w-full rounded-full border border-line/60 bg-[linear-gradient(90deg,#f69d88_0%,#ecc972_32%,#d2ee39_62%,#86c87d_84%,#4f9a68_100%)]">
          <span
            aria-hidden="true"
            style={{ left: `calc(${Math.max(4, Math.min(96, score))}% - 12px)` }}
            className="absolute top-1/2 -translate-y-1/2 size-6 rounded-full border-2 border-surface bg-[#dcf097] shadow-[0_0_0_2px_rgba(167,187,89,0.55)] transition-all duration-500"
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-subtle tabular-metrics">
          <span>0</span>
          <span>25</span>
          <span>50</span>
          <span>75</span>
          <span>100</span>
        </div>
      </div>

      {/* Bottom Clean Capsule History Summary */}
      <div className="flex items-center justify-between gap-2 rounded-full bg-surface-muted/85 px-4 py-2.5 text-[11.5px] text-muted tabular-metrics">
        <span>
          New: <strong className="font-medium text-ink">{summary.newLeadsToday}</strong>
        </span>
        <span>
          Tasks: <strong className="font-medium text-ink">{summary.pendingTasks}</strong>
        </span>
        <span>
          Overdue: <strong className="font-medium text-coral">{summary.overdueFollowUps}</strong>
        </span>
      </div>
    </section>
  );
}
