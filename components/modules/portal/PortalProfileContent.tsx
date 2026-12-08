"use client";

import { useEffect, useState } from "react";
import { useOperationsSuiteMutations, usePortalOverviewQuery } from "@/hooks";
import { Button, FormField, Icon, Input, StatusBadge } from "@/components/ui";

export function PortalProfileContent() {
  const { data: portal } = usePortalOverviewQuery();
  const { updatePortalProfile } = useOperationsSuiteMutations();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!portal) return;
    setFullName(portal.fullName);
    setPhone(portal.phone);
  }, [portal]);

  if (!portal) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    await updatePortalProfile.mutateAsync({ fullName: fullName.trim(), phone: phone.trim() });
    setEditing(false);
  };

  return (
    <div className="rounded-[24px] border border-line bg-surface p-5 sm:p-7 shadow-[var(--shadow-card)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
        <div>
          <h1 className="text-xl font-medium text-ink">Personal &amp; Business Profile</h1>
          <p className="text-xs text-muted">Verified Tax Beam client account record</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge label={portal.customerCode} tone="lime" />
          <Button variant="outline" size="sm" onClick={() => setEditing((v) => !v)}>
            <Icon name="pencil" size={14} />
            <span>{editing ? "Cancel" : "Update Contact"}</span>
          </Button>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Primary Authorized Contact" required>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </FormField>
            <FormField label="Registered Phone Number" required>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} required className="font-mono" />
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="lime" size="sm" type="submit" disabled={updatePortalProfile.isPending}>
              {updatePortalProfile.isPending ? "Saving..." : "Save Contact Updates"}
            </Button>
          </div>
        </form>
      ) : (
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
      )}
    </div>
  );
}
