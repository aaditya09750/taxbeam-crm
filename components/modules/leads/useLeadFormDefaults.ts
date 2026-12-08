"use client";

import { useCallback, useMemo } from "react";
import {
  useLeadSourcesQuery,
  useStagesQuery,
  useTaxServicesQuery,
  useUsersQuery,
} from "@/hooks";
import type { LeadFormValues } from "@/lib/validations";
import { useSessionStore } from "@/stores";

/**
 * Resolves role-aware defaults and dropdown options shared by Create Lead modal & page.
 */
export function useLeadFormDefaults(unassignedLabel = "Unassigned (Orphan Queue)") {
  const { user } = useSessionStore();
  const { data: stages = [] } = useStagesQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: services = [] } = useTaxServicesQuery();
  const { data: sources = [] } = useLeadSourcesQuery();

  const leadStages = useMemo(
    () => [...stages.filter((s) => s.scope === "LEAD")].sort((a, b) => a.order - b.order),
    [stages],
  );

  const defaultStageId = useMemo(
    () => leadStages.find((s) => s.isDefault || s.slug === "new-lead")?.id ?? leadStages[0]?.id ?? "",
    [leadStages],
  );

  const defaultService = useMemo(
    () => services.find((s) => s.active) ?? services[0],
    [services],
  );

  const defaultSourceCode = useMemo(
    () => sources.find((s) => s.active)?.code ?? sources[0]?.code ?? "WEBSITE",
    [sources],
  );

  const activeExecs = useMemo(
    () => users.filter((u) => u.active && u.role !== "CUSTOMER"),
    [users],
  );

  // Default ownership to the signed-in staff member so created leads stay in their own pipeline.
  const defaultOwnerId = useMemo(() => {
    if (user && user.role !== "CUSTOMER") {
      const matched = activeExecs.find((exec) => exec.id === user.id || exec.email === user.email);
      if (matched) return matched.id;
    }
    return activeExecs[0]?.id ?? "";
  }, [activeExecs, user]);

  const execOptions = useMemo(
    () => [
      { value: "", label: unassignedLabel },
      ...activeExecs.map((u) => ({
        value: u.id,
        label: user && u.id === user.id ? `${u.name} (You)` : u.name,
      })),
    ],
    [activeExecs, unassignedLabel, user],
  );

  const buildDefaultValues = useCallback(
    (): LeadFormValues => ({
      fullName: "",
      businessName: "",
      email: "",
      phone: "",
      categoryId: defaultService?.categoryId ?? "",
      serviceId: defaultService?.id ?? "",
      serviceCategory: defaultService?.name ?? "GST Registration & Filing",
      source: defaultSourceCode,
      subSource: "",
      priority: "HIGH",
      temperature: "HOT",
      stageId: defaultStageId,
      assignedToId: defaultOwnerId,
      estimatedValueInr: defaultService?.defaultFeeInr ?? 18000,
      city: "",
      state: "",
      gstOrPanRef: "",
      tagsText: "",
      expectedOnboardingDate: "",
      notesSummary: "",
    }),
    [defaultOwnerId, defaultService, defaultSourceCode, defaultStageId],
  );

  return {
    currentUser: user,
    stages: leadStages,
    users,
    services,
    sources,
    defaultStageId,
    defaultService,
    defaultSourceCode,
    defaultOwnerId,
    execOptions,
    buildDefaultValues,
  };
}
