import type { Metadata } from "next";
import { crmServerService } from "@/services/server/crmServerService";
import { StatusBadge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Business Profile",
  description: "Authorized personal and business profile details on Tax Beam Customer Portal.",
};

export default async function CustomerPortalProfilePage() {
  const portal = await crmServerService.getPortalOverviewForCustomer();

  return (
    <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-7 shadow-[var(--shadow-card)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-medium text-ink">Personal &amp; Business Profile</h1>
          <p className="text-xs text-muted">Verified Tax Beam client account record</p>
        </div>
        <StatusBadge label={portal.customerCode} tone="lime" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs uppercase text-muted">Full Name</p>
          <p className="mt-1 text-sm font-medium text-ink">{portal.fullName}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-muted">Business Name</p>
          <p className="mt-1 text-sm font-medium text-ink">{portal.businessName}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-muted">Registered Email</p>
          <p className="mt-1 text-sm font-medium text-ink">{portal.email}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-muted">Registered Phone</p>
          <p className="mt-1 text-sm font-medium text-ink tabular-metrics">{portal.phone}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs uppercase text-muted">Active Tax / Compliance Engagement</p>
          <p className="mt-1 text-sm font-medium text-forest">{portal.serviceCategory}</p>
        </div>
      </div>
    </div>
  );
}
