"use client";

import { useEffect, useMemo, useState } from "react";
import { useLeadSuiteMutations, useLeadsQuery, useUsersQuery } from "@/hooks";
import { parseCsvText } from "@/lib";
import { Button, FormField, Modal, SegmentTabs, Select, Textarea } from "@/components/ui";

interface BulkReassignModalProps {
  open: boolean;
  onClose: () => void;
  selectedLeadIds: string[];
  onDone?: () => void;
}

export function BulkReassignModal({ open, onClose, selectedLeadIds, onDone }: BulkReassignModalProps) {
  const { data: users = [] } = useUsersQuery();
  const { data: leads = [] } = useLeadsQuery();
  const { bulkAssignLeads } = useLeadSuiteMutations();

  const [mode, setMode] = useState(selectedLeadIds.length > 0 ? "selection" : "csv");
  const [ownerId, setOwnerId] = useState("");
  const [csvText, setCsvText] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(selectedLeadIds.length > 0 ? "selection" : "csv");
    setOwnerId("");
    setSubmitError(null);
  }, [open, selectedLeadIds.length]);

  const execOptions = useMemo(
    () => [
      { value: "", label: "Select Sales Executive..." },
      ...users
        .filter((u) => u.active && u.role !== "CUSTOMER")
        .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` })),
    ],
    [users],
  );

  const csvMatches = useMemo(() => {
    if (!csvText.trim()) return { byOwner: new Map<string, string[]>(), matchedCount: 0, rowCount: 0 };
    const parsed = parseCsvText(csvText);
    const byOwner = new Map<string, string[]>();
    let matchedCount = 0;

    for (const row of parsed.rows) {
      const email = (row.email || row.Email || "").trim().toLowerCase();
      const phone = (row.phone || row.Phone || "").trim();
      const assigneeKey = (row.owner || row.assignee || row.Assignee || "").trim().toLowerCase();
      const matchedLead = leads.find((l) => (email && l.email.toLowerCase() === email) || (phone && l.phone === phone));
      const matchedUser = users.find(
        (u) => u.active && u.role !== "CUSTOMER" && (u.email.toLowerCase() === assigneeKey || u.name.toLowerCase() === assigneeKey),
      );
      if (matchedLead && matchedUser) {
        const list = byOwner.get(matchedUser.id) ?? [];
        list.push(matchedLead.id);
        byOwner.set(matchedUser.id, list);
        matchedCount += 1;
      }
    }

    return { byOwner, matchedCount, rowCount: parsed.rows.length };
  }, [csvText, leads, users]);

  const handleAssignSelection = async () => {
    if (!ownerId || selectedLeadIds.length === 0) return;
    setSubmitError(null);
    try {
      await bulkAssignLeads.mutateAsync({ leadIds: selectedLeadIds, ownerId });
      onDone?.();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to reassign selected leads.");
    }
  };

  const handleCsvReassign = async () => {
    if (csvMatches.matchedCount === 0) {
      setSubmitError("No CSV rows matched existing active leads and executives. Format: email,owner");
      return;
    }
    setSubmitError(null);
    try {
      for (const [execId, ids] of csvMatches.byOwner.entries()) {
        await bulkAssignLeads.mutateAsync({ leadIds: ids, ownerId: execId });
      }
      setCsvText("");
      onDone?.();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to apply CSV reassignment.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bulk Reassign Leads"
      subtitle="Transfer selected leads or apply CSV ownership mapping"
      size="md"
    >
      <div className="space-y-4">
        {submitError && (
          <div className="rounded-[14px] border border-danger/30 bg-danger-soft px-4 py-3 text-xs text-danger">
            {submitError}
          </div>
        )}

        <SegmentTabs
          value={mode}
          onChange={setMode}
          options={[
            { value: "selection", label: `Selected (${selectedLeadIds.length})` },
            { value: "csv", label: "CSV Mapping" },
          ]}
        />

        {mode === "selection" ? (
          <div className="space-y-4">
            <FormField label="Assign To Sales Executive" required>
              <Select value={ownerId} onChange={setOwnerId} options={execOptions} />
            </FormField>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="lime"
                disabled={!ownerId || selectedLeadIds.length === 0 || bulkAssignLeads.isPending}
                onClick={() => void handleAssignSelection()}
              >
                {bulkAssignLeads.isPending ? "Reassigning..." : `Reassign ${selectedLeadIds.length} Lead(s)`}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <FormField
              label="CSV Mapping (email,owner)"
              hint={
                csvText.trim()
                  ? `Matched ${csvMatches.matchedCount} of ${csvMatches.rowCount} CSV row(s).`
                  : undefined
              }
            >
              <Textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={`email,owner\nrohan@kulkarnilogistics.in,priya@taxbeam.com`}
              />
            </FormField>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="lime"
                disabled={csvMatches.matchedCount === 0 || bulkAssignLeads.isPending}
                onClick={() => void handleCsvReassign()}
              >
                {bulkAssignLeads.isPending ? "Applying..." : `Apply (${csvMatches.matchedCount} Matched)`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
