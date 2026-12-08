"use client";

import { useState } from "react";
import { useLeadSourcesQuery, useLeadSuiteMutations, useStagesQuery, useTaxServicesQuery } from "@/hooks";
import { autoMapLeadHeaders, parseCsvText } from "@/lib";
import type { LeadFormValues } from "@/lib/validations";
import { Button, FormField, Icon, Modal, Select, Textarea } from "@/components/ui";

const TARGET_FIELDS = [
  { value: "", label: "Ignore Column" },
  { value: "fullName", label: "Contact Name *" },
  { value: "businessName", label: "Business Name" },
  { value: "email", label: "Email Address" },
  { value: "phone", label: "Phone Number *" },
  { value: "serviceCategory", label: "Tax Service Category" },
  { value: "source", label: "Lead Source" },
  { value: "city", label: "City" },
  { value: "state", label: "State" },
  { value: "notesSummary", label: "Notes" },
];

const SAMPLE_CSV = `Name,Business,Email,Phone,Service,Source,City
Meenakshi Rao,Rao Logistics LLP,meenakshi@raologistics.in,+91 98451 12098,GST Registration & Filing,WEBSITE,Bengaluru
Devendra Joshi,Joshi Textiles Pvt Ltd,devendra@joshitex.in,+91 98220 44319,Company Incorporation,REFERRAL,Pune`;

export function LeadImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { importLeads } = useLeadSuiteMutations();
  const { data: stages = [] } = useStagesQuery();
  const { data: sources = [] } = useLeadSourcesQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const [step, setStep] = useState<"upload" | "map">("upload");
  const [rawCsv, setRawCsv] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  const defaultStageId = stages.find((s) => s.scope === "LEAD" && s.isDefault)?.id ?? stages.find((s) => s.scope === "LEAD")?.id ?? "";

  const parseAndProceed = (text: string) => {
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) return;
    setHeaders(parsed.headers);
    setRows(parsed.rows);
    setMapping(autoMapLeadHeaders(parsed.headers));
    setStep("map");
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result ?? "");
      setRawCsv(content);
      parseAndProceed(content);
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    const sourceLookup = new Map<string, string>();
    for (const s of sources) {
      sourceLookup.set(s.code.toUpperCase(), s.code);
      sourceLookup.set(s.name.toUpperCase(), s.code);
    }
    const fallbackService = services.find((s) => s.active) ?? services[0];

    const mappedRows: LeadFormValues[] = rows
      .map((row) => {
        const record: Record<string, string> = {};
        for (const [csvHeader, fieldKey] of Object.entries(mapping)) {
          if (fieldKey) record[fieldKey] = row[csvHeader] ?? "";
        }
        const rawSource = (record.source ?? "WEBSITE").trim().toUpperCase();
        const matchedSource = sourceLookup.get(rawSource) ?? "OTHER";
        const matchedService = services.find(
          (srv) =>
            srv.name.toLowerCase() === (record.serviceCategory ?? "").trim().toLowerCase() ||
            srv.code.toLowerCase() === (record.serviceCategory ?? "").trim().toLowerCase(),
        );
        return {
          fullName: record.fullName || "Imported Contact",
          businessName: record.businessName || "Tax Client Inquiry",
          email: record.email || "lead@example.in",
          phone: record.phone || "+91 90000 00000",
          categoryId: matchedService?.categoryId ?? fallbackService?.categoryId,
          serviceId: matchedService?.id ?? fallbackService?.id,
          serviceCategory: matchedService?.name ?? (record.serviceCategory || fallbackService?.name || "GST Registration & Filing"),
          source: matchedSource,
          priority: "MEDIUM" as const,
          temperature: "WARM" as const,
          stageId: defaultStageId,
          assignedToId: null,
          city: record.city || undefined,
          state: record.state || undefined,
          notesSummary: record.notesSummary || "Imported via Tax Beam CSV batch.",
        };
      })
      .filter((r) => Boolean(r.fullName && r.phone));

    await importLeads.mutateAsync(mappedRows);
    setStep("upload");
    setRawCsv("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import Leads from CSV"
      subtitle="Upload CSV or paste tabular leads with smart column mapping"
      size="lg"
    >
      {step === "upload" ? (
        <div className="space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-line-strong bg-canvas/70 p-6 text-center transition-colors hover:border-lime-ring hover:bg-lime-tint/30">
            <span className="grid size-11 place-items-center rounded-full bg-surface border border-line text-forest">
              <Icon name="upload" size={20} />
            </span>
            <p className="mt-2.5 text-sm font-medium text-ink">Choose CSV file from computer</p>
            <p className="mt-0.5 text-xs text-muted">Supports Name, Business, Email, Phone, Service, Source, City</p>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
          </label>

          <FormField label="Or Paste CSV Data">
            <Textarea
              value={rawCsv}
              onChange={(e) => setRawCsv(e.target.value)}
              placeholder="Paste CSV rows including header line..."
            />
          </FormField>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setRawCsv(SAMPLE_CSV);
                parseAndProceed(SAMPLE_CSV);
              }}
            >
              Load Sample Tax CSV
            </Button>

            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="lime" disabled={!rawCsv.trim()} onClick={() => parseAndProceed(rawCsv)}>
                Preview &amp; Map Columns
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-[18px] border border-line bg-canvas/70 p-3.5 text-xs text-muted">
            Detected <strong className="text-ink tabular-metrics">{rows.length}</strong> row(s) across{" "}
            <strong className="text-ink tabular-metrics">{headers.length}</strong> columns.
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {headers.map((header) => (
              <div key={header} className="rounded-[16px] border border-line bg-surface p-3 space-y-1.5">
                <p className="text-xs font-medium text-ink">CSV: {header}</p>
                <Select
                  value={mapping[header] ?? ""}
                  onChange={(nextField) => setMapping((prev) => ({ ...prev, [header]: nextField }))}
                  options={TARGET_FIELDS}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
            <Button variant="outline" onClick={() => setStep("upload")}>
              Back
            </Button>
            <Button variant="lime" disabled={importLeads.isPending} onClick={handleImport}>
              Import {rows.length} Leads
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
