"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib";
import type { LeadFormValues } from "@/lib/validations";
import { crmClientService } from "@/services";
import type { CallLog, CallingProvider, FollowUpItem, Lead, PipelineStage, TaskItem } from "@/types";

export function useDashboardQuery() {
  return useQuery({
    queryKey: ["taxbeam", "dashboard"],
    queryFn: () => crmClientService.getDashboardSummary(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useLeadsQuery() {
  return useQuery({
    queryKey: ["taxbeam", "leads"],
    queryFn: () => crmClientService.getLeads(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useStagesQuery() {
  return useQuery({
    queryKey: ["taxbeam", "stages"],
    queryFn: () => crmClientService.getStages(),
    staleTime: 1000 * 60 * 10,
  });
}

export function useCustomersQuery() {
  return useQuery({
    queryKey: ["taxbeam", "customers"],
    queryFn: () => crmClientService.getCustomers(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useCallsQuery() {
  return useQuery({
    queryKey: ["taxbeam", "calls"],
    queryFn: () => crmClientService.getCallLogs(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useTasksQuery() {
  return useQuery({
    queryKey: ["taxbeam", "tasks"],
    queryFn: () => crmClientService.getTasks(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useFollowUpsQuery() {
  return useQuery({
    queryKey: ["taxbeam", "follow-ups"],
    queryFn: () => crmClientService.getFollowUps(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: ["taxbeam", "notifications"],
    queryFn: () => crmClientService.getNotifications(),
    staleTime: 1000 * 60 * 2,
  });
}

export function useUsersQuery() {
  return useQuery({
    queryKey: ["taxbeam", "users"],
    queryFn: () => crmClientService.getUsers(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useCallingConnectionsQuery() {
  return useQuery({
    queryKey: ["taxbeam", "calling-connections"],
    queryFn: () => crmClientService.getCallingConnections(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useLeadMutations() {
  const queryClient = useQueryClient();

  const createLead = useMutation({
    mutationFn: async (values: LeadFormValues) => {
      const existing = crmClientService.getLeads();
      const users = crmClientService.getUsers();
      const owner = users.find((u) => u.id === values.assignedToId) ?? null;
      const now = new Date().toISOString();
      const nextLead: Lead = {
        id: `lead-${Date.now()}`,
        leadCode: `TB-L-${100 + existing.length + 1}`,
        fullName: values.fullName,
        businessName: values.businessName,
        email: values.email,
        phone: values.phone,
        serviceCategory: values.serviceCategory,
        source: values.source,
        priority: values.priority,
        temperature: values.temperature,
        stageId: values.stageId,
        assignedToId: owner?.id ?? null,
        assignedToName: owner?.name ?? null,
        estimatedValueInr: values.estimatedValueInr,
        notesSummary: values.notesSummary,
        lastCallAt: null,
        nextFollowUpAt: null,
        convertedCustomerId: null,
        createdAt: now,
        updatedAt: now,
      };
      crmClientService.saveLeads([nextLead, ...existing]);
      return nextLead;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Lead saved to CRM.");
    },
  });

  const updateLeadStage = useMutation({
    mutationFn: async ({ leadId, toStageId }: { leadId: string; toStageId: string }) => {
      const leads = crmClientService.getLeads();
      const stages = crmClientService.getStages();
      const targetStage = stages.find((s) => s.id === toStageId);
      const updated = leads.map((lead) =>
        lead.id === leadId ? { ...lead, stageId: toStageId, updatedAt: new Date().toISOString() } : lead,
      );
      crmClientService.saveLeads(updated);
      return targetStage?.name ?? "Updated";
    },
    onSuccess: (stageName) => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(`Pipeline stage updated to "${stageName}".`);
    },
  });

  const logCall = useMutation({
    mutationFn: async (entry: Omit<CallLog, "id" | "startedAt">) => {
      const calls = crmClientService.getCallLogs();
      const nextCall: CallLog = {
        ...entry,
        id: `call-${Date.now()}`,
        startedAt: new Date().toISOString(),
      };
      crmClientService.saveCallLogs([nextCall, ...calls]);
      return nextCall;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Call activity & notes saved.");
    },
  });

  const createTask = useMutation({
    mutationFn: async (task: Omit<TaskItem, "id" | "createdAt" | "completedAt" | "status">) => {
      const tasks = crmClientService.getTasks();
      const next: TaskItem = {
        ...task,
        id: `task-${Date.now()}`,
        status: "PENDING",
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
      crmClientService.saveTasks([next, ...tasks]);
      return next;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Task assigned with reminder active.");
    },
  });

  const createFollowUp = useMutation({
    mutationFn: async (fup: Omit<FollowUpItem, "id" | "createdAt" | "completedAt" | "status">) => {
      const items = crmClientService.getFollowUps();
      const next: FollowUpItem = {
        ...fup,
        id: `fup-${Date.now()}`,
        status: "UPCOMING",
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
      crmClientService.saveFollowUps([next, ...items]);
      return next;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Follow-up scheduled cleanly.");
    },
  });

  const toggleCallingConnection = useMutation({
    mutationFn: async (provider: CallingProvider) => {
      const list = crmClientService.getCallingConnections();
      const updated = list.map((conn) =>
        conn.provider === provider
          ? {
              ...conn,
              connected: !conn.connected,
              accountEmail: !conn.connected ? "team@taxbeam.com" : null,
              extensionNumber: !conn.connected ? (provider === "ZOOM_PHONE" ? "Ext 204" : "Ext 310") : null,
              lastSyncedAt: !conn.connected ? new Date().toISOString() : null,
            }
          : conn,
      );
      crmClientService.saveCallingConnections(updated);
      return updated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "calling-connections"] });
      toast.success("Calling integration state updated.");
    },
  });

  const addPipelineStage = useMutation({
    mutationFn: async (stage: Omit<PipelineStage, "id" | "slug" | "order" | "isDefault">) => {
      const existing = crmClientService.getStages();
      const scoped = existing.filter((s) => s.scope === stage.scope);
      const next: PipelineStage = {
        ...stage,
        id: `stg-${Date.now()}`,
        slug: stage.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        order: scoped.length + 1,
        isDefault: false,
      };
      crmClientService.saveStages([...existing, next]);
      return next;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "stages"] });
      toast.success("Custom pipeline stage added.");
    },
  });

  return {
    createLead,
    updateLeadStage,
    logCall,
    createTask,
    createFollowUp,
    toggleCallingConnection,
    addPipelineStage,
  };
}
