"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib";
import type { ConvertLeadValues, LeadFormValues, LeadSourceFormValues } from "@/lib/validations";
import { leadService } from "@/services";
import type { LeadAttachment, SavedLeadView } from "@/types";

export function useLeadDetailQuery(leadId: string) {
  return useQuery({
    queryKey: ["taxbeam", "lead", leadId],
    queryFn: () => leadService.getById(leadId),
    enabled: Boolean(leadId),
  });
}

export function useLeadActivitiesQuery(entityType: "LEAD" | "CUSTOMER", entityId: string) {
  return useQuery({
    queryKey: ["taxbeam", "activities", entityType, entityId],
    queryFn: () => leadService.listActivities(entityType, entityId),
    enabled: Boolean(entityId),
  });
}

export function useLeadStageHistoryQuery(entityId: string) {
  return useQuery({
    queryKey: ["taxbeam", "stage-history", entityId],
    queryFn: () => leadService.listStageHistory(entityId),
    enabled: Boolean(entityId),
  });
}

export function useLeadAttachmentsQuery(leadId: string) {
  return useQuery({
    queryKey: ["taxbeam", "attachments", leadId],
    queryFn: () => leadService.listAttachments(leadId),
    enabled: Boolean(leadId),
  });
}

export function useLeadSourcesQuery() {
  return useQuery({
    queryKey: ["taxbeam", "lead-sources"],
    queryFn: () => leadService.listSources(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useLeadSubSourcesQuery() {
  return useQuery({
    queryKey: ["taxbeam", "lead-sub-sources"],
    queryFn: () => leadService.listSubSources(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useSavedLeadViewsQuery() {
  return useQuery({
    queryKey: ["taxbeam", "saved-lead-views"],
    queryFn: () => leadService.listSavedViews(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useLeadSuiteMutations() {
  const queryClient = useQueryClient();

  const updateLead = useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<LeadFormValues> }) => leadService.update(id, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Lead details updated cleanly.");
    },
  });

  const bulkAssignLeads = useMutation({
    mutationFn: ({ leadIds, ownerId }: { leadIds: string[]; ownerId: string | null }) =>
      leadService.bulkAssign(leadIds, ownerId),
    onSuccess: async (_res, vars) => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(`Assigned ${vars.leadIds.length} lead(s) cleanly.`);
    },
  });

  const bulkUpdateLeadStage = useMutation({
    mutationFn: ({ leadIds, stageId }: { leadIds: string[]; stageId: string }) =>
      leadService.bulkUpdateStage(leadIds, stageId),
    onSuccess: async (_res, vars) => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(`Updated stage for ${vars.leadIds.length} lead(s).`);
    },
  });

  const deleteLeads = useMutation({
    mutationFn: (leadIds: string[]) => leadService.deleteMany(leadIds),
    onSuccess: async (_res, leadIds) => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(`Removed ${leadIds.length} lead(s).`);
    },
  });

  const importLeads = useMutation({
    mutationFn: (rows: LeadFormValues[]) => leadService.importRows(rows),
    onSuccess: async (count) => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(`Imported ${count} leads cleanly.`);
    },
  });

  const convertLead = useMutation({
    mutationFn: ({ leadId, input }: { leadId: string; input: ConvertLeadValues }) =>
      leadService.convertToCustomer(leadId, input),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(`Converted cleanly to Customer ${res.customerCode}.`);
    },
  });

  const addLeadNote = useMutation({
    mutationFn: ({ leadId, note, actorName }: { leadId: string; note: string; actorName: string }) =>
      leadService.appendActivity({
        entityType: "LEAD",
        entityId: leadId,
        kind: "NOTE",
        title: "Executive Note Added",
        description: note,
        actorName,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "activities"] });
      toast.success("Note saved to lead timeline.");
    },
  });

  const addLeadAttachment = useMutation({
    mutationFn: (att: Omit<LeadAttachment, "id" | "uploadedAt">) => leadService.addAttachment(att),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "attachments"] });
      toast.success("Document metadata attached.");
    },
  });

  const createLeadSource = useMutation({
    mutationFn: (input: LeadSourceFormValues) => leadService.createSource(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "lead-sources"] });
      toast.success("Lead source added cleanly.");
    },
  });

  const toggleLeadSource = useMutation({
    mutationFn: (id: string) => leadService.toggleSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "lead-sources"] });
      toast.success("Lead source visibility updated.");
    },
  });

  const saveLeadView = useMutation({
    mutationFn: (view: Omit<SavedLeadView, "id">) => leadService.saveView(view),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "saved-lead-views"] });
      toast.success("Custom view saved.");
    },
  });

  return {
    updateLead,
    bulkAssignLeads,
    bulkUpdateLeadStage,
    deleteLeads,
    importLeads,
    convertLead,
    addLeadNote,
    addLeadAttachment,
    createLeadSource,
    toggleLeadSource,
    saveLeadView,
  };
}
