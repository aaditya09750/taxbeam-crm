"use client";

import { useState } from "react";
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

  const execOptions = [
    { value: "", label: "Select Sales Executive..." },
    ...users
      .filter((u) => u.active && u.role !== "CUSTOMER")
      .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` })),
  ];

  const handleAssignSelection = async () => {
    if (!ownerId || selectedLeadIds.length === 0) return;
    await bulkAssignLeads.mutateAsync({ leadIds: selectedLeadIds, ownerId });
    onDone?.();
    onClose();
  };

  const handleCsvReassign = async () => {
    const parsed = parseCsvText(csvText);
    const byOwner = new Map<string, string[]>();

    for (const row of parsed.rows) {
      const email = (row.email || row.Email || "").trim().toLowerCase();
      const phone = (row.phone || row.Phone || "").trim();
      const assigneeKey = (row.owner || row.assignee || row.Assignee || "").trim().toLowerCase();
      const matchedLead = leads.find((l) => l.email.toLowerCase() === email || l.phone === phone);
      const matchedUser = users.find(
        (u) => u.email.toLowerCase() === assigneeKey || u.name.toLowerCase() === assigneeKey,
      );
      if (matchedLead && matchedUser) {
        const list = byOwner.get(matchedUser.id) ?? [];
        list.push(matchedLead.id);
        byOwner.set(matchedUser.id, list);
      }
    }

    for (const [execId, ids] of byOwner.entries()) {
      await bulkAssignLeads.mutateAsync({ leadIds: ids, ownerId: execId });
    }
    setCsvText("");
    onDone?.();
    onClose();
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
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="lime"
                disabled={!ownerId || selectedLeadIds.length === 0 || bulkAssignLeads.isPending}
                onClick={handleAssignSelection}
              >
                Reassign {selectedLeadIds.length} Lead(s)
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <FormField label="CSV Mapping (email,owner)">
              <Textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={`email,owner\nrohan@kulkarnilogistics.in,priya@taxbeam.com`}
              />
            </FormField>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="lime" disabled={!csvText.trim() || bulkAssignLeads.isPending} onClick={handleCsvReassign}>
                Apply CSV Reassignment
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
