"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_ROUTES } from "@/constants";
import {
  useCallsQuery,
  useFollowUpsQuery,
  useLeadActivitiesQuery,
  useLeadAttachmentsQuery,
  useLeadDetailQuery,
  useLeadMutations,
  useLeadStageHistoryQuery,
  useLeadSuiteMutations,
  useStagesQuery,
  useTasksQuery,
  useUsersQuery,
} from "@/hooks";
import { formatCurrencyInr, formatDuration, formatIstDate, formatIstDateTime } from "@/lib";
import { useSessionStore } from "@/stores";
import { ActivityTimeline, ClickToCallButton, CreateTaskModal, ScheduleFollowUpModal } from "@/components/shared";
import { Button, EmptyState, Icon, SegmentTabs, Select, StatusBadge, Textarea } from "@/components/ui";
import { ConvertLeadModal } from "./ConvertLeadModal";
import { LeadFormModal } from "./LeadFormModal";

export function LeadProfileContent({ leadId }: { leadId: string }) {
  const { user } = useSessionStore();
  const { data: lead, isLoading, isError, error, refetch } = useLeadDetailQuery(leadId);
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: activities = [] } = useLeadActivitiesQuery("LEAD", leadId);
  const { data: stageHistory = [] } = useLeadStageHistoryQuery(leadId);
  const { data: attachments = [] } = useLeadAttachmentsQuery(leadId);
  const { data: allCalls = [] } = useCallsQuery();
  const { data: allTasks = [] } = useTasksQuery();
  const { data: allFollowUps = [] } = useFollowUpsQuery();

  const { updateLeadStage } = useLeadMutations();
  const { bulkAssignLeads, addLeadNote, addLeadAttachment } = useLeadSuiteMutations();

  const [tab, setTab] = useState("overview");
  const [noteInput, setNoteInput] = useState("");
  const [docName, setDocName] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="rounded-[24px] border border-line bg-surface p-8 text-sm text-muted">Loading lead profile...</div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        title="Unable to load lead profile"
        description={error instanceof Error ? error.message : "Verify permissions or retry."}
        icon="info"
        action={
          <Button variant="lime" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!lead) {
    return (
      <EmptyState
        title="Lead record not found"
        description="This lead may have been deleted or merged."
        icon="users"
        action={
          <Link href={APP_ROUTES.LEADS}>
            <Button variant="lime">Back to All Leads</Button>
          </Link>
        }
      />
    );
  }

  const leadStages = stages.filter((s) => s.scope === "LEAD").sort((a, b) => a.order - b.order);
  const leadCalls = allCalls.filter((c) => c.entityId === lead.id);
  const leadTasks = allTasks.filter((t) => t.entityId === lead.id);
  const leadFollowUps = allFollowUps.filter((f) => f.entityId === lead.id);

  const execOptions = [
    { value: "", label: "Unassigned" },
    ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
  ];

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    await addLeadNote.mutateAsync({
      leadId: lead.id,
      note: noteInput.trim(),
      actorName: user?.name ?? "Sales Executive",
    });
    setNoteInput("");
  };

  const handleAddDocMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    await addLeadAttachment.mutateAsync({
      leadId: lead.id,
      name: docName.trim(),
      category: "KYC",
      sizeLabel: "280 KB",
      uploadedByName: user?.name ?? "Sales Executive",
    });
    setDocName("");
  };

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <div className="rounded-[26px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={APP_ROUTES.LEADS}
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line-strong bg-surface-muted text-ink hover:bg-lime"
              aria-label="Back to leads"
            >
              <Icon name="chevron-left" size={16} />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-ink truncate">{lead.fullName}</h1>
                <StatusBadge label={`Score ${lead.leadScore ?? 60}`} tone="lime" />
                <StatusBadge
                  label={lead.temperature}
                  tone={lead.temperature === "HOT" ? "danger" : lead.temperature === "WARM" ? "warning" : "neutral"}
                />
                {lead.convertedCustomerId && <StatusBadge label="Converted Customer" tone="positive" />}
              </div>
              <p className="text-xs sm:text-sm text-muted truncate">
                {lead.leadCode} • {lead.businessName} • {lead.serviceCategory}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ClickToCallButton
              entityType="LEAD"
              entityId={lead.id}
              entityName={lead.fullName}
              phoneNumber={lead.phone}
            />
            <Button variant="outline" size="sm" onClick={() => setFollowUpOpen(true)}>
              <Icon name="calendar-clock" size={14} />
              <span>Follow-Up</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTaskOpen(true)}>
              <Icon name="check-square" size={14} />
              <span>Add Task</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Icon name="pencil" size={14} />
              <span>Edit</span>
            </Button>
            {!lead.convertedCustomerId && (
              <Button variant="lime" size="sm" onClick={() => setConvertOpen(true)}>
                <Icon name="user-check" size={14} />
                <span>Convert to Customer</span>
              </Button>
            )}
          </div>
        </div>

        {/* Interactive Stage Stepper & Owner Row */}
        <div className="grid grid-cols-1 gap-3 border-t border-line pt-4 md:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">Pipeline Stage</p>
            <Select
              value={lead.stageId}
              onChange={(toStageId) => updateLeadStage.mutate({ leadId: lead.id, toStageId })}
              options={leadStages.map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">Lead Owner</p>
            <Select
              value={lead.assignedToId ?? ""}
              onChange={(ownerId) => bulkAssignLeads.mutate({ leadIds: [lead.id], ownerId: ownerId || null })}
              options={execOptions}
            />
          </div>
        </div>
      </div>

      <SegmentTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "Overview & Details" },
          { value: "activity", label: `Timeline (${activities.length})` },
          { value: "calls", label: `Calls (${leadCalls.length})` },
          { value: "followups", label: `Follow-Ups (${leadFollowUps.length})` },
          { value: "tasks", label: `Tasks (${leadTasks.length})` },
          { value: "notes", label: `Notes & Docs (${attachments.length})` },
        ]}
      />

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="lg:col-span-7 rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-4">
            <h2 className="text-sm font-medium text-ink">Contact &amp; Tax Business Profile</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-[16px] bg-canvas/75 p-3.5">
                <span className="text-muted">Phone Number</span>
                <p className="mt-1 font-medium text-ink tabular-metrics">{lead.phone}</p>
              </div>
              <div className="rounded-[16px] bg-canvas/75 p-3.5">
                <span className="text-muted">Email Address</span>
                <p className="mt-1 font-medium text-ink break-all">{lead.email}</p>
              </div>
              <div className="rounded-[16px] bg-canvas/75 p-3.5">
                <span className="text-muted">GSTIN / PAN Reference</span>
                <p className="mt-1 font-medium text-ink tabular-metrics">{lead.gstOrPanRef || "Not added yet"}</p>
              </div>
              <div className="rounded-[16px] bg-canvas/75 p-3.5">
                <span className="text-muted">Estimated Retainer / Fee</span>
                <p className="mt-1 font-medium text-forest tabular-metrics">
                  {formatCurrencyInr(lead.estimatedValueInr)}
                </p>
              </div>
              <div className="rounded-[16px] bg-canvas/75 p-3.5">
                <span className="text-muted">Location</span>
                <p className="mt-1 font-medium text-ink">
                  {lead.city ? `${lead.city}${lead.state ? `, ${lead.state}` : ""}` : "India"}
                </p>
              </div>
              <div className="rounded-[16px] bg-canvas/75 p-3.5">
                <span className="text-muted">Target Onboarding</span>
                <p className="mt-1 font-medium text-ink tabular-metrics">
                  {formatIstDate(lead.expectedOnboardingDate)}
                </p>
              </div>
            </div>
            <div className="rounded-[18px] border border-line bg-surface-muted/40 p-4">
              <p className="text-xs font-medium text-ink">Requirement Summary</p>
              <p className="mt-1 text-xs text-muted leading-relaxed">{lead.notesSummary}</p>
            </div>
          </section>

          <section className="lg:col-span-5 rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
            <h2 className="text-sm font-medium text-ink">Stage Transition History</h2>
            {stageHistory.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">No stage changes logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {stageHistory.map((h) => (
                  <div key={h.id} className="rounded-[16px] border border-line bg-canvas/70 p-3 text-xs space-y-1">
                    <p className="font-medium text-ink">
                      {h.fromStageName} &rarr; <span className="text-forest">{h.toStageName}</span>
                    </p>
                    <p className="text-muted">
                      By {h.changedByName} • <span className="tabular-metrics">{formatIstDateTime(h.changedAt)}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "activity" && <ActivityTimeline items={activities} />}

      {tab === "calls" && (
        <div className="space-y-2.5">
          {leadCalls.length === 0 ? (
            <EmptyState
              title="No calls logged"
              description="Use Click-to-Call above to log the first call."
              icon="phone-call"
            />
          ) : (
            leadCalls.map((call) => (
              <div key={call.id} className="rounded-[20px] border border-line bg-surface p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge
                    label={`${call.provider} • ${call.status}`}
                    tone={call.status === "COMPLETED" ? "positive" : "danger"}
                  />
                  <span className="text-xs text-muted tabular-metrics">
                    {formatDuration(call.durationSeconds)} • {formatIstDateTime(call.startedAt)}
                  </span>
                </div>
                <p className="text-xs text-ink-soft">{call.notes}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "followups" && (
        <div className="space-y-2.5">
          {leadFollowUps.length === 0 ? (
            <EmptyState
              title="No follow-ups scheduled"
              description="Schedule the next callback date."
              icon="calendar-clock"
            />
          ) : (
            leadFollowUps.map((fup) => (
              <div
                key={fup.id}
                className="rounded-[20px] border border-line bg-surface p-4 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{fup.remarks}</p>
                  <p className="text-xs text-muted tabular-metrics">
                    {fup.channelHint} • {formatIstDateTime(fup.scheduledAt)}
                  </p>
                </div>
                <StatusBadge
                  label={fup.status}
                  tone={fup.status === "OVERDUE" ? "danger" : fup.status === "COMPLETED" ? "positive" : "lime"}
                />
              </div>
            ))
          )}
        </div>
      )}

      {tab === "tasks" && (
        <div className="space-y-2.5">
          {leadTasks.length === 0 ? (
            <EmptyState
              title="No tasks assigned"
              description="Assign a checklist task for this client."
              icon="check-square"
            />
          ) : (
            leadTasks.map((t) => (
              <div
                key={t.id}
                className="rounded-[20px] border border-line bg-surface p-4 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{t.title}</p>
                  <p className="text-xs text-muted tabular-metrics">
                    {t.assignedToName} • Due {formatIstDateTime(t.dueDate)}
                  </p>
                </div>
                <StatusBadge
                  label={t.status}
                  tone={t.status === "COMPLETED" ? "positive" : t.status === "OVERDUE" ? "danger" : "warning"}
                />
              </div>
            ))
          )}
        </div>
      )}

      {tab === "notes" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={handleSaveNote}
            className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3"
          >
            <h2 className="text-sm font-medium text-ink">Add Timeline Note</h2>
            <Textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Write tax consultation note, objection, or pricing discussion..."
            />
            <Button type="submit" variant="lime" size="sm" disabled={!noteInput.trim()}>
              Save Note
            </Button>
          </form>

          <div className="rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
            <h2 className="text-sm font-medium text-ink">Client Documents &amp; Refs</h2>
            <form onSubmit={handleAddDocMeta} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="Document filename e.g. PAN_Copy.pdf"
                className="h-10 flex-1 rounded-[12px] border border-line-strong bg-canvas px-3 text-xs text-ink focus:border-lime-ring focus:outline-none"
              />
              <Button type="submit" variant="outline" size="sm">
                <Icon name="paperclip" size={14} />
                <span>Attach</span>
              </Button>
            </form>
            <div className="space-y-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-[14px] border border-line bg-canvas/60 p-3 text-xs"
                >
                  <span className="flex items-center gap-2 font-medium text-ink truncate">
                    <Icon name="file-text" size={14} className="text-forest" />
                    <span className="truncate">{att.name}</span>
                  </span>
                  <span className="text-muted shrink-0 tabular-metrics">{att.sizeLabel}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <LeadFormModal open={editOpen} onClose={() => setEditOpen(false)} editingLead={lead} />
      <ConvertLeadModal lead={convertOpen ? lead : null} onClose={() => setConvertOpen(false)} />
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
    </div>
  );
}
