"use client";

import { useState } from "react";
import { CALLING_PROVIDER_LABELS } from "@/constants";
import { useCallingConnectionsQuery, useCustomersQuery, useLeadsQuery } from "@/hooks";
import { toast } from "@/lib";
import { useDialerStore } from "@/stores";
import type { CallingProvider, EntityType } from "@/types";
import { Button, FormField, Icon, Input, Modal, Select } from "@/components/ui";

interface DialerModalProps {
  open: boolean;
  onClose: () => void;
}

export function DialerModal({ open, onClose }: DialerModalProps) {
  const { data: leads = [] } = useLeadsQuery();
  const { data: customers = [] } = useCustomersQuery();
  const { data: connections = [] } = useCallingConnectionsQuery();
  const { startCall } = useDialerStore();

  const defaultProvider: CallingProvider =
    connections.find((c) => c.connected)?.provider ?? "ZOOM_PHONE";

  const [provider, setProvider] = useState<CallingProvider>(defaultProvider);
  const [targetKey, setTargetKey] = useState("manual");
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");

  const directoryOptions = [
    { value: "manual", label: "Dial Custom Number Manually" },
    ...leads.map((l) => ({
      value: `LEAD:${l.id}`,
      label: `Lead: ${l.fullName} (${l.phone})`,
    })),
    ...customers.map((c) => ({
      value: `CUSTOMER:${c.id}`,
      label: `Customer: ${c.fullName} (${c.phone})`,
    })),
  ];

  const handleDial = () => {
    let entityType: EntityType = "LEAD";
    let entityId = "orphan-manual";
    let entityName = manualName.trim() || "Inbound / Custom Number";
    let phoneNumber = manualPhone.trim();

    if (targetKey !== "manual") {
      const [kind, id] = targetKey.split(":");
      if (kind === "CUSTOMER") {
        const cust = customers.find((c) => c.id === id);
        if (cust) {
          entityType = "CUSTOMER";
          entityId = cust.id;
          entityName = cust.fullName;
          phoneNumber = cust.phone;
        }
      } else {
        const lead = leads.find((l) => l.id === id);
        if (lead) {
          entityType = "LEAD";
          entityId = lead.id;
          entityName = lead.fullName;
          phoneNumber = lead.phone;
        }
      }
    }

    if (phoneNumber.length < 6) {
      toast.warning("Enter or select a valid phone number before dialing.");
      return;
    }

    startCall({ entityType, entityId, entityName, phoneNumber, provider });
    toast.info(`Dialing ${entityName} via ${CALLING_PROVIDER_LABELS[provider]}...`);
    setManualName("");
    setManualPhone("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Enterprise Dialer"
      subtitle="Place an outbound Zoom Phone or RingCentral call and auto-log outcomes."
    >
      <div className="space-y-4">
        <FormField label="Calling Provider">
          <Select
            value={provider}
            onChange={(val) => setProvider(val as CallingProvider)}
            options={[
              { value: "ZOOM_PHONE", label: "Zoom Phone Workspace" },
              { value: "RINGCENTRAL", label: "RingCentral Cloud" },
            ]}
          />
        </FormField>

        <FormField label="Select Contact or Custom Number">
          <Select
            value={targetKey}
            onChange={setTargetKey}
            options={directoryOptions}
          />
        </FormField>

        {targetKey === "manual" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Caller / Contact Name">
              <Input
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="e.g. Suresh Gupta"
              />
            </FormField>
            <FormField label="Phone Number" required>
              <Input
                value={manualPhone}
                onChange={(e) => setManualPhone(e.target.value)}
                placeholder="+91 98200 11223"
                className="font-mono"
              />
            </FormField>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="lime" onClick={handleDial}>
            <Icon name="phone-call" size={15} />
            <span>Start Call Now</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
