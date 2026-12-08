"use client";

import { useEffect, useState } from "react";
import {
  useLeadActivitiesQuery,
  useOperationsSuiteMutations,
  useStagesQuery,
} from "@/hooks";
import { formatIstDateTime } from "@/lib";
import type { Customer } from "@/types";
import {
  ActivityTimeline,
  ClickToCallButton,
  CreateTaskModal,
  ScheduleFollowUpModal,
} from "@/components/shared";
import {
  Button,
  Drawer,
  FormField,
  Icon,
  Select,
  StatusBadge,
  Switch,
  Textarea,
} from "@/components/ui";

interface CustomerDetailDrawerProps {
  customer: Customer | null;
  onClose: () => void;
}

export function CustomerDetailDrawer({ customer, onClose }: CustomerDetailDrawerProps) {
  const { data: stages = [] } = useStagesQuery();
  const { data: activities = [] } = useLeadActivitiesQuery("CUSTOMER", customer?.id ?? "");
  const { toggleCustomerPortal, updateCustomerStage } = useOperationsSuiteMutations();

  const [stageId, setStageId] = useState("");
  const [officialMessage, setOfficialMessage] = useState("");
  const [publishError, setPublishError] = useState<string | null>(null);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);

  const customerStages = stages
    .filter((s) => s.scope === "CUSTOMER")
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (!customer) return;
    setStageId(customer.customerStageId);
    setOfficialMessage("");
    setPublishError(null);
  }, [customer]);

  const handlePublishUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    if (!stageId) {
      setPublishError("Select a Customer Compliance Stage.");
      return;
    }
    setPublishError(null);
    try {
      await updateCustomerStage.mutateAsync({
        customerId: customer.id,
        customerStageId: stageId,
        officialMessage: officialMessage.trim() || undefined,
      });
      setOfficialMessage("");
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : "Could not publish stage update.");
    }
  };

  return (
    <>
      <Drawer
        open={Boolean(customer)}
        onClose={onClose}
        title={customer ? customer.fullName : "Customer Record"}
        subtitle={customer ? `${customer.customerCode} • ${customer.businessName}` : ""}
        headerActions={
          customer ? (
            <ClickToCallButton
              entityType="CUSTOMER"
              entityId={customer.id}
              entityName={customer.fullName}
              phoneNumber={customer.phone}
              compact
            />
          ) : null
        }
      >
        {customer && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-line bg-surface-muted/60 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted uppercase">Customer Portal Access</p>
                <p className="text-xs text-ink-soft mt-0.5">
                  Controls client login &amp; milestone visibility on `/portal`.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={customer.portalEnabled ? "Active" : "Paused"}
                  tone={customer.portalEnabled ? "positive" : "neutral"}
                />
                <Switch
                  checked={customer.portalEnabled}
                  onChange={() => toggleCustomerPortal.mutate(customer.id)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] uppercase text-muted">Email</p>
                <p className="font-medium text-ink truncate">{customer.email}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-muted">Phone</p>
                <p className="font-medium text-ink tabular-metrics">{customer.phone}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-muted">Engagement</p>
                <p className="font-medium text-forest">{customer.serviceCategory}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-muted">GSTIN / PAN</p>
                <p className="font-mono text-xs text-ink">{customer.gstOrPanRef ?? "Pending verification"}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-muted">Account Owner</p>
                <p className="font-medium text-ink">{customer.assignedToName ?? "Unassigned"}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-muted">Converted On</p>
                <p className="text-xs text-ink-soft tabular-metrics">{formatIstDateTime(customer.convertedAt)}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setFollowUpOpen(true)}>
                <Icon name="calendar-clock" size={14} />
                <span>Schedule Follow-Up</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setTaskOpen(true)}>
                <Icon name="check-circle" size={14} />
                <span>Assign Task</span>
              </Button>
              <ClickToCallButton
                entityType="CUSTOMER"
                entityId={customer.id}
                entityName={customer.fullName}
                phoneNumber={customer.phone}
              />
            </div>

            <form
              noValidate
              onSubmit={handlePublishUpdate}
              className="rounded-2xl border border-lime-ring/50 bg-lime-tint/35 p-4 space-y-3"
            >
              {publishError && (
                <div className="rounded-[12px] border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                  {publishError}
                </div>
              )}
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wide text-forest">
                  Publish Official Portal Milestone
                </p>
                <StatusBadge label="Synced to Client Portal" tone="lime" dot={false} />
              </div>

              <FormField label="Customer Compliance Stage">
                <Select
                  value={stageId}
                  onChange={setStageId}
                  options={customerStages.map((s) => ({ value: s.id, label: s.name }))}
                />
              </FormField>

              <FormField label="Client-Facing Status Note (Visible on Portal)">
                <Textarea
                  rows={3}
                  value={officialMessage}
                  onChange={(e) => setOfficialMessage(e.target.value)}
                  placeholder="e.g. Verified GST reconciliation sheet and initiated ARN filing..."
                />
              </FormField>

              <Button
                type="submit"
                variant="forest"
                size="sm"
                className="w-full"
                disabled={updateCustomerStage.isPending}
              >
                {updateCustomerStage.isPending ? "Publishing..." : "Update Stage & Notify Portal"}
              </Button>
            </form>

            <div className="space-y-3">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                Engagement Activity History
              </h3>
              <ActivityTimeline items={activities} />
            </div>
          </div>
        )}
      </Drawer>

      {customer && (
        <>
          <ScheduleFollowUpModal
            open={followUpOpen}
            onClose={() => setFollowUpOpen(false)}
            entityType="CUSTOMER"
            entityId={customer.id}
            entityName={customer.fullName}
            phoneNumber={customer.phone}
          />
          <CreateTaskModal
            open={taskOpen}
            onClose={() => setTaskOpen(false)}
            entityType="CUSTOMER"
            entityId={customer.id}
            entityName={customer.fullName}
          />
        </>
      )}
    </>
  );
}
