"use client";

import { useEffect, useMemo, useState } from "react";
import { useOperationsSuiteMutations } from "@/hooks";
import { useLeadFormDefaults } from "@/components/modules/leads";
import type { CallLog } from "@/types";
import { Button, FormField, Input, Modal, Select } from "@/components/ui";

interface ConvertOrphanCallModalProps {
  call: CallLog | null;
  onClose: () => void;
}

export function ConvertOrphanCallModal({ call, onClose }: ConvertOrphanCallModalProps) {
  const { services, defaultOwnerId, execOptions } = useLeadFormDefaults("Unassigned (Leave in Queue)");
  const { convertOrphanCallToLead } = useOperationsSuiteMutations();

  const activeServices = useMemo(() => services.filter((s) => s.active), [services]);

  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [serviceCategory, setServiceCategory] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!call) return;
    setFullName("");
    setBusinessName("");
    setEmail("");
    setServiceCategory(activeServices[0]?.name ?? "GST Registration & Filing");
    setAssignedToId(defaultOwnerId);
    setNameError(null);
    setEmailError(null);
    setSubmitError(null);
  }, [call, activeServices, defaultOwnerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!call) return;
    setNameError(null);
    setEmailError(null);
    setSubmitError(null);

    const cleanName = fullName.trim();
    if (cleanName.length < 2 || !/[A-Za-z]/.test(cleanName)) {
      setNameError("Enter a valid contact name (at least 2 letters).");
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError("Enter a valid email address or leave blank.");
      return;
    }

    try {
      await convertOrphanCallToLead.mutateAsync({
        callId: call.id,
        fullName: cleanName,
        businessName: businessName.trim() || `${cleanName} Enterprises`,
        email:
          cleanEmail ||
          `contact.${call.phoneNumber.replace(/\D/g, "").slice(-6) || "client"}@taxbeam.client`,
        serviceCategory: serviceCategory || activeServices[0]?.name || "GST Registration & Filing",
        assignedToId: assignedToId || null,
      });
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not convert orphan call.");
    }
  };

  return (
    <Modal
      open={Boolean(call)}
      onClose={onClose}
      title="Convert Orphan Call to Lead"
      subtitle={call ? `Phone ${call.phoneNumber} • Will link full call log into CRM` : ""}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {submitError && (
          <div className="rounded-[13px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Contact Name" required error={nameError ?? undefined}>
            <Input
              maxLength={80}
              hasError={Boolean(nameError)}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rajesh Patel"
            />
          </FormField>
          <FormField label="Business / Company Name">
            <Input
              maxLength={120}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Patel Exports LLP"
            />
          </FormField>
        </div>

        <FormField label="Email Address" error={emailError ?? undefined}>
          <Input
            type="email"
            inputMode="email"
            maxLength={120}
            hasError={Boolean(emailError)}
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
          <Button type="button" variant="ghost" onClick={onClose} disabled={convertOrphanCallToLead.isPending}>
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
