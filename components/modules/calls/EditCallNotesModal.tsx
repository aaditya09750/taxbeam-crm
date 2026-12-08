"use client";

import { useEffect, useState } from "react";
import { CALL_OUTCOME_OPTIONS } from "@/constants";
import { useOperationsSuiteMutations } from "@/hooks";
import type { CallLog, CallOutcome } from "@/types";
import { Button, FormField, Modal, Select, Textarea } from "@/components/ui";

interface EditCallNotesModalProps {
  call: CallLog | null;
  onClose: () => void;
}

export function EditCallNotesModal({ call, onClose }: EditCallNotesModalProps) {
  const { updateCallNotes } = useOperationsSuiteMutations();
  const [outcome, setOutcome] = useState<CallOutcome>("INTERESTED");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!call) return;
    setOutcome(call.outcome);
    setNotes(call.notes);
  }, [call]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!call) return;
    await updateCallNotes.mutateAsync({ callId: call.id, outcome, notes });
    onClose();
  };

  return (
    <Modal
      open={Boolean(call)}
      onClose={onClose}
      title={call ? `Edit Call Remarks • ${call.entityName}` : "Edit Call Remarks"}
      subtitle={call ? `${call.phoneNumber} • Logged by ${call.executiveName}` : ""}
    >
      <form onSubmit={handleSave} className="space-y-4">
        <FormField label="Call Outcome" required>
          <Select
            value={outcome}
            onChange={(val) => setOutcome(val as CallOutcome)}
            options={CALL_OUTCOME_OPTIONS}
          />
        </FormField>

        <FormField label="Call Summary & Next Action" required>
          <Textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record fee discussion, GST questions, or callback agreement..."
          />
        </FormField>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={updateCallNotes.isPending}>
            {updateCallNotes.isPending ? "Saving..." : "Save Remarks"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
