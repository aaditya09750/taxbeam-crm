"use client";

import { usePortalOverviewQuery } from "@/hooks";
import { cn, formatIstDateTime } from "@/lib";
import { Button, EmptyState, Icon, ModuleSkeleton, StatusBadge } from "@/components/ui";

export function PortalOverviewContent() {
  const { data: portal, isLoading, isError, error, refetch } = usePortalOverviewQuery();

  if (isLoading && !portal) {
    return <ModuleSkeleton />;
  }

  if (isError || !portal) {
    return (
      <EmptyState
        title="Customer Portal Unavailable"
        description={
          error instanceof Error
            ? error.message
            : "Your Customer Portal status is currently paused or unlinked. Contact Tax Beam support."
        }
        icon="info"
        action={
          <Button variant="lime" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  const completedCount = portal.milestones.filter((m) => m.completed).length;
  const totalCount = Math.max(1, portal.milestones.length);
  const progressPct = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] border border-lime-ring/50 bg-gradient-to-br from-forest via-forest to-forest-soft p-6 sm:p-7 text-white shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-lime px-3 py-1 text-xs font-medium text-ink">
                {portal.customerCode}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/85">
                Verified Client Portal
              </span>
            </div>
            <h1 className="mt-3 text-xl sm:text-2xl font-medium tracking-tight">
              Welcome back, {portal.fullName}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-white/75">
              {portal.businessName} • {portal.serviceCategory}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 px-4 py-3 text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-wider text-white/70">Current Stage</p>
            <p className="mt-0.5 text-base font-medium text-lime">{portal.currentStageLabel}</p>
            <p className="mt-0.5 text-[11px] text-white/70 tabular-metrics">
              {completedCount} of {totalCount} milestones cleared ({progressPct}%)
            </p>
          </div>
        </div>

        <div className="mt-5 h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-lime transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-medium text-ink">Filing &amp; Compliance Milestones</h2>
            <p className="text-xs text-muted">Live progress synced directly from your Tax Beam compliance team</p>
          </div>
          <StatusBadge label={portal.currentStageLabel} tone="lime" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {portal.milestones.map((step, index) => (
            <div
              key={step.id}
              className={cn(
                "rounded-2xl border p-4 transition-all",
                step.current
                  ? "border-lime-ring bg-lime-tint/70 shadow-xs"
                  : step.completed
                    ? "border-positive/25 bg-positive-soft/35"
                    : "border-line bg-surface-muted/40",
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-muted">STEP 0{index + 1}</span>
                {step.completed ? (
                  <span className="grid size-6 place-items-center rounded-full bg-positive text-white">
                    <Icon name="check" size={13} />
                  </span>
                ) : step.current ? (
                  <span className="size-2.5 rounded-full bg-lime border border-forest" />
                ) : (
                  <span className="size-2.5 rounded-full bg-line-strong" />
                )}
              </div>
              <p className="mt-2.5 text-sm font-medium text-ink">{step.label}</p>
              <p className="mt-1 text-[11px] text-muted tabular-metrics">
                {step.updatedAt ? formatIstDateTime(step.updatedAt) : "Queued next"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-[24px] border border-line bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-4">
        <div>
          <h2 className="text-base font-medium text-ink">Official Compliance Updates</h2>
          <p className="text-xs text-muted">Curated status releases from Tax Beam</p>
        </div>

        <div className="space-y-3">
          {portal.statusUpdates.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line p-5 text-center text-xs text-muted">
              No status updates released yet.
            </p>
          ) : (
            portal.statusUpdates.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-line bg-surface-muted/45 p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-ink">{item.title}</p>
                    <StatusBadge label={item.stageLabel} tone="forest" dot={false} />
                  </div>
                  <p className="text-xs sm:text-sm text-ink-soft leading-relaxed">{item.message}</p>
                </div>
                <span className="shrink-0 text-[11px] text-subtle tabular-metrics">
                  {formatIstDateTime(item.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
