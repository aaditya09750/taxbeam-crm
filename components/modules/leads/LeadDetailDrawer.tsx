"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import { useLeadActivitiesQuery, useLeadMutations, useStagesQuery } from "@/hooks";
import { formatCurrencyInr } from "@/lib";
import type { Lead } from "@/types";
import { ActivityTimeline, ClickToCallButton, CreateTaskModal, ScheduleFollowUpModal } from "@/components/shared";
import { Button, Drawer, Icon, Select, StatusBadge } from "@/components/ui";

interface LeadDetailDrawerProps {
  lead: Lead | null;
  onClose: () => void;
  onEdit?: (lead: Lead) => void;
  onConvert?: (lead: Lead) => void;
}

export function LeadDetailDrawer({ lead, onClose, onEdit, onConvert }: LeadDetailDrawerProps) {
  const { data: stages = [] } = useStagesQuery();
  const { updateLeadStage } = useLeadMutations();
  const { data: activities = [] } = useLeadActivitiesQuery("LEAD", lead?.id ?? "");
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);

  if (!lead) return null;

  const leadStages = stages.filter((s) => s.scope === "LEAD");

  return (
    <>
      <Drawer
        open={!!lead}
        onClose={onClose}
        title={lead.fullName}
        subtitle={`${lead.leadCode} • ${lead.businessName}`}
        headerActions={
          <ClickToCallButton entityType="LEAD" entityId={lead.id} entityName={lead.fullName} phoneNumber={lead.phone} />
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 rounded-[22px] border border-line bg-canvas/70 p-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase text-muted">Phone &amp; Email</p>
              <p className="mt-1 text-sm font-medium text-ink">{lead.phone}</p>
              <p className="text-xs text-muted break-all">{lead.email}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase text-muted">Service &amp; Value</p>
              <p className="mt-1 text-sm font-medium text-ink">{lead.serviceCategory}</p>
              <p className="text-xs text-forest font-medium tabular-metrics">
                {formatCurrencyInr(lead.estimatedValueInr)}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-[11px] uppercase text-muted">Update Pipeline Stage</p>
              <Select
                value={lead.stageId}
                onChange={(nextStageId) => updateLeadStage.mutate({ leadId: lead.id, toStageId: nextStageId })}
                options={leadStages.map((s) => ({ value: s.id, label: s.name }))}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={lead.temperature} tone={lead.temperature === "HOT" ? "danger" : "lime"} />
            <StatusBadge label={`Score ${lead.leadScore ?? 60}`} tone="positive" />
            <StatusBadge label={`Priority: ${lead.priority}`} tone="neutral" />
            <StatusBadge label={lead.assignedToName ?? "Unassigned"} tone="forest" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={`${APP_ROUTES.LEADS}/${lead.id}`} onClick={onClose}>
              <Button variant="lime" size="sm">
                <Icon name="arrow-up-right" size={14} />
                <span>Full Profile</span>
              </Button>
            </Link>
            {onEdit && (
              <Button variant="outline" size="sm" onClick={() => onEdit(lead)}>
                <Icon name="pencil" size={14} />
                <span>Edit</span>
              </Button>
            )}
            {onConvert && !lead.convertedCustomerId && (
              <Button variant="forest" size="sm" onClick={() => onConvert(lead)}>
                <Icon name="user-check" size={14} />
                <span>Convert</span>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setFollowUpOpen(true)}>
              <Icon name="calendar-clock" size={14} />
              <span>Follow-Up</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTaskOpen(true)}>
              <Icon name="check-square" size={14} />
              <span>Task</span>
            </Button>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-medium text-ink">Lead Activity History</h3>
            <ActivityTimeline items={activities} />
          </div>
        </div>
      </Drawer>

      <ScheduleFollowUpModal
        open={followUpOpen}
        onClose={() => setFollowUpOpen(false)}
        entityType="LEAD"
        entityId={lead.id}
        entityName={lead.fullName}
        phoneNumber={lead.phone}
      />

      <CreateTaskModal
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        entityType="LEAD"
        entityId={lead.id}
        entityName={lead.fullName}
      />
    </>
  );
}
