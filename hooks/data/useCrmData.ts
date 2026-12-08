"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib";
import type { LeadFormValues } from "@/lib/validations";
import { callService, crmClientService, leadService, taskFollowUpService, userSettingsService } from "@/services";
import type { CallLog, CallingProvider, FollowUpItem, PipelineStage, TaskItem } from "@/types";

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
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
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
    mutationFn: (values: LeadFormValues) => leadService.create(values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Lead saved to CRM.");
    },
  });

  const updateLeadStage = useMutation({
    mutationFn: async ({ leadId, toStageId }: { leadId: string; toStageId: string }) => {
      await leadService.update(leadId, { stageId: toStageId });
      const stages = await userSettingsService.listStages();
      return stages.find((s) => s.id === toStageId)?.name ?? "Updated";
    },
    onSuccess: async (stageName) => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(`Pipeline stage updated to "${stageName}".`);
    },
  });

  const logCall = useMutation({
    mutationFn: (entry: Omit<CallLog, "id" | "startedAt">) => callService.create(entry),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Call activity & notes saved.");
    },
  });

  const createTask = useMutation({
    mutationFn: (task: Omit<TaskItem, "id" | "createdAt" | "completedAt" | "status">) =>
      taskFollowUpService.createTask(task),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Task assigned with reminder active.");
    },
  });

  const createFollowUp = useMutation({
    mutationFn: (fup: Omit<FollowUpItem, "id" | "createdAt" | "completedAt" | "status">) =>
      taskFollowUpService.createFollowUp(fup),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Follow-up scheduled cleanly.");
    },
  });

  const toggleCallingConnection = useMutation({
    mutationFn: (provider: CallingProvider) => userSettingsService.toggleCallingConnection(provider),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "calling-connections"] });
      toast.success("Calling integration state updated.");
    },
  });

  const addPipelineStage = useMutation({
    mutationFn: (stage: Omit<PipelineStage, "id" | "slug" | "order" | "isDefault">) =>
      userSettingsService.addStage(stage),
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
