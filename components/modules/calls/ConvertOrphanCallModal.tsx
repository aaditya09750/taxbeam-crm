"use client";

import { useEffect, useState } from "react";
import { useOperationsSuiteMutations, useTaxServicesQuery, useUsersQuery } from "@/hooks";
import type { CallLog } from "@/types";
import { Button, FormField, Input, Modal, Select } from "@/components/ui";

interface ConvertOrphanCallModalProps {
  call: CallLog | null;
  onClose: () => void;
}

export function ConvertOrphanCallModal({ call, onClose }: ConvertOrphanCallModalProps) {
  const { data: users = [] } = useUsersQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { convertOrphanCallToLead } = useOperationsSuiteMutations();

  const activeServices = services.filter((s) => s.active);
  const firstActiveExecId = users.find((u) => u.active && u.role !== "CUSTOMER")?.id ?? "";

  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [serviceCategory, setServiceCategory] = useState<string>("");
  const [assignedToId, setAssignedToId] = useState("");

  useEffect(() => {
    if (!serviceCategory && activeServices.length > 0) {
      setServiceCategory(activeServices[0].name);
    }
    if (!assignedToId && firstActiveExecId) {
      setAssignedToId(firstActiveExecId);
    }
  }, [activeServices, serviceCategory, firstActiveExecId, assignedToId]);

  const execOptions = [
    { value: "", label: "Unassigned (Leave in Queue)" },
    ...users.filter((u) => u.active && u.role !== "CUSTOMER").map((u) => ({ value: u.id, label: u.name })),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!call || !fullName.trim()) return;

    await convertOrphanCallToLead.mutateAsync({
      callId: call.id,
      fullName: fullName.trim(),
      businessName: businessName.trim() || `${fullName.trim()} Enterprises`,
      email: email.trim() || `contact.${call.phoneNumber.replace(/\D/g, "").slice(-6)}@taxbeam.client`,
      serviceCategory: serviceCategory || activeServices[0]?.name || "GST Registration & Filing",
      assignedToId: assignedToId || null,
    });
    setFullName("");
    setBusinessName("");
    setEmail("");
    onClose();
  };

  return (
    <Modal
      open={Boolean(call)}
      onClose={onClose}
      title="Convert Orphan Call to Lead"
      subtitle={call ? `Phone ${call.phoneNumber} • Will link full call log into CRM` : ""}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Contact Name" required>
            <Input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rajesh Patel"
            />
          </FormField>
          <FormField label="Business / Company Name">
            <Input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Patel Exports LLP"
            />
          </FormField>
        </div>

        <FormField label="Email Address">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="rajesh@patelexports.in"
          />
        </FormField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Tax Service Interest">
            <Select
              value={serviceCategory}
              onChange={setServiceCategory}
              options={activeServices.map((s) => ({ value: s.name, label: s.name }))}
            />
          </FormField>
          <FormField label="Assign Owner">
            <Select value={assignedToId} onChange={setAssignedToId} options={execOptions} />
          </FormField>
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="lime" disabled={convertOrphanCallToLead.isPending}>
            {convertOrphanCallToLead.isPending ? "Creating Lead..." : "Create Lead & Link Call"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
