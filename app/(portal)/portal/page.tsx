import type { Metadata } from "next";
import { crmServerService } from "@/services/server/crmServerService";
import { formatIstDateTime } from "@/lib";
import { Icon, StatusBadge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Customer Portal",
  description: "Track your Tax Beam service progress and official status updates privately.",
};

export default async function CustomerPortalHomePage() {
  const portal = await crmServerService.getPortalOverviewForCustomer();

  return (
    <div className="space-y-5">
      <section className="rounded-[24px] sm:rounded-[28px] border border-lime-ring/50 bg-forest p-5 sm:p-7 text-white shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-lime">Welcome, {portal.fullName}</p>
            <h1 className="mt-1 text-xl sm:text-2xl font-medium tracking-tight">{portal.businessName}</h1>
            <p className="mt-1 text-xs sm:text-sm text-white/80">
              {portal.serviceCategory} • Client ID: {portal.customerCode}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-lime px-4 py-1.5 text-xs font-semibold text-ink">
            <span className="size-2 rounded-full bg-forest" />
            Current Stage: {portal.currentStageLabel}
          </span>
        </div>
      </section>

      {/* Customer-Facing Service Progress Tracker (Strict Privacy Wall) */}
      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-base font-medium text-ink">Service Progress Milestones</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {portal.milestones.map((m, idx) => (
            <div
              key={m.id}
              className={`rounded-[18px] border p-4 ${
                m.current
                  ? "border-lime-ring bg-lime-tint/70"
                  : m.completed
                    ? "border-positive/25 bg-positive-soft/35"
                    : "border-line bg-canvas/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted">Step {idx + 1}</span>
                <Icon
                  name={m.completed ? "check-circle" : m.current ? "clock" : "sparkles"}
                  size={16}
                  className={m.completed ? "text-positive" : m.current ? "text-forest" : "text-subtle"}
                />
              </div>
              <p className="mt-2 text-sm font-medium text-ink">{m.label}</p>
              <p className="mt-1 text-[11px] text-muted tabular-metrics">
                {m.updatedAt ? formatIstDateTime(m.updatedAt) : "Pending"}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Official Status Updates Feed (zero internal notes or call logs exposed) */}
      <section className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-ink">Recent Official Updates</h2>
          <StatusBadge label="Client-Safe View" tone="positive" />
        </div>
        <div className="space-y-2.5">
          {portal.statusUpdates.map((upd) => (
            <div key={upd.id} className="rounded-[18px] border border-line bg-canvas/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">{upd.title}</p>
                <StatusBadge label={upd.stageLabel} tone="lime" />
              </div>
              <p className="mt-1 text-xs text-muted leading-relaxed">{upd.message}</p>
              <p className="mt-1.5 text-[11px] text-subtle tabular-metrics">{formatIstDateTime(upd.createdAt)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
