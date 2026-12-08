"use client";

import { useState } from "react";
import { useOperationsSuiteMutations } from "@/hooks";
import type { FollowUpItem } from "@/types";
import {
  Button,
  DateTimePicker,
  FormField,
  Modal,
  Switch,
  Textarea,
} from "@/components/ui";

interface CompleteFollowUpModalProps {
  followUp: FollowUpItem | null;
  onClose: () => void;
}

export function CompleteFollowUpModal({ followUp, onClose }: CompleteFollowUpModalProps) {
  const { completeFollowUp } = useOperationsSuiteMutations();

  const [outcomeNote, setOutcomeNote] = useState("");
  const [chainNext, setChainNext] = useState(false);
  const [nextScheduledAt, setNextScheduledAt] = useState("");
  const [nextRemarks, setNextRemarks] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp || !outcomeNote.trim()) return;

    await completeFollowUp.mutateAsync({
      followUpId: followUp.id,
      outcomeNote: outcomeNote.trim(),
      nextScheduledAt: chainNext && nextScheduledAt ? new Date(nextScheduledAt).toISOString() : undefined,
      nextRemarks: chainNext ? nextRemarks.trim() : undefined,
    });

    setOutcomeNote("");
    setChainNext(false);
    setNextScheduledAt("");
    setNextRemarks("");
    onClose();
  };

  return (
    <Modal
      open={Boolean(followUp)}
      onClose={onClose}
      title={followUp ? `Complete Follow-Up • ${followUp.entityName}` : "Complete Follow-Up"}
      subtitle={followUp ? `${followUp.phoneNumber} • Scheduled: ${followUp.remarks}` : ""}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Outcome & Client Response" required>
          <Textarea
            required
            rows={3}
            value={outcomeNote}
            onChange={(e) => setOutcomeNote(e.target.value)}
            placeholder="e.g. Client shared ITR password & approved engagement fee..."
          />
        </FormField>

        <div className="rounded-2xl border border-line bg-surface-muted/50 p-3.5 space-y-3">
          <Switch
            checked={chainNext}
            onChange={setChainNext}
            label="Schedule next follow-up immediately"
          />

          {chainNext && (
            <div className="space-y-3 pt-1">
              <FormField label="Next Follow-Up Date & Time" required>
                <DateTimePicker
                  mode="datetime"
                  value={nextScheduledAt}
                  onChange={setNextScheduledAt}
                  placeholder="Pick next follow-up slot..."
                />
              </FormField>
              <FormField label="Next Follow-Up Objective">
                <Textarea
                  rows={2}
                  value={nextRemarks}
                  onChange={(e) => setNextRemarks(e.target.value)}
                  placeholder="e.g. Confirm GST GSTR-3B reconciliation confirmation..."
                />
              </FormField>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={completeFollowUp.isPending}>
            {completeFollowUp.isPending ? "Completing..." : chainNext ? "Complete & Chain Next" : "Mark Completed"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
