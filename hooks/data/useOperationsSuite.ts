"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib";
import { callService, customerService, taskFollowUpService, userSettingsService } from "@/services";
import type { BrandSettings, CallOutcome, ModuleKey, PipelineStage, TaskStatus, UserRole } from "@/types";

export function useCustomerDetailQuery(id: string) {
  return useQuery({
    queryKey: ["taxbeam", "customer", id],
    queryFn: () => customerService.getById(id),
    enabled: Boolean(id),
  });
}

export function usePortalOverviewQuery() {
  return useQuery({
    queryKey: ["taxbeam", "portal-overview"],
    queryFn: () => customerService.getPortalOverview(),
    staleTime: 1000 * 60 * 2,
  });
}

export function useBrandingQuery() {
  return useQuery({
    queryKey: ["taxbeam", "branding"],
    queryFn: () => userSettingsService.getBranding(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useOperationsSuiteMutations() {
  const queryClient = useQueryClient();

  const toggleCustomerPortal = useMutation({
    mutationFn: (customerId: string) => customerService.togglePortal(customerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Customer portal access updated.");
    },
  });

  const updateCustomerStage = useMutation({
    mutationFn: ({
      customerId,
      customerStageId,
      officialMessage,
    }: {
      customerId: string;
      customerStageId: string;
      officialMessage?: string;
    }) => customerService.updateStage(customerId, customerStageId, officialMessage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Customer milestone & portal status updated.");
    },
  });

  const updatePortalProfile = useMutation({
    mutationFn: (patch: { fullName: string; phone: string }) => customerService.updatePortalProfile(patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "portal-overview"] });
      toast.success("Portal contact details saved.");
    },
  });

  const updateTaskStatus = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      taskFollowUpService.updateTaskStatus(taskId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Task status updated.");
    },
  });

  const deleteTask = useMutation({
    mutationFn: (taskId: string) => taskFollowUpService.deleteTask(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Task removed.");
    },
  });

  const completeFollowUp = useMutation({
    mutationFn: ({
      followUpId,
      outcomeNote,
      nextScheduledAt,
      nextRemarks,
    }: {
      followUpId: string;
      outcomeNote: string;
      nextScheduledAt?: string;
      nextRemarks?: string;
    }) => taskFollowUpService.completeFollowUp(followUpId, { outcomeNote, nextScheduledAt, nextRemarks }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Follow-up completed cleanly.");
    },
  });

  const rescheduleFollowUp = useMutation({
    mutationFn: ({ followUpId, nextScheduledAt }: { followUpId: string; nextScheduledAt: string }) =>
      taskFollowUpService.rescheduleFollowUp(followUpId, nextScheduledAt),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Follow-up rescheduled.");
    },
  });

  const updateFollowUp = useMutation({
    mutationFn: ({
      followUpId,
      patch,
    }: {
      followUpId: string;
      patch: { remarks?: string; channelHint?: "CALL" | "EMAIL" | "MEETING"; assignedToId?: string };
    }) => taskFollowUpService.updateFollowUp(followUpId, patch),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Follow-up updated.");
    },
  });

  const deleteFollowUp = useMutation({
    mutationFn: (followUpId: string) => taskFollowUpService.deleteFollowUp(followUpId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Follow-up removed.");
    },
  });

  const syncOverdueReminders = useMutation({
    mutationFn: () => userSettingsService.syncOverdueReminders(),
    onSuccess: async (res) => {
      await queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success(
        res.notificationsCreated > 0
          ? `Synced alerts: ${res.notificationsCreated} new overdue reminder(s) queued.`
          : "All overdue tasks & follow-ups synced cleanly.",
      );
    },
  });

  const updateCallNotes = useMutation({
    mutationFn: ({ callId, outcome, notes }: { callId: string; outcome: CallOutcome; notes: string }) =>
      callService.updateNotes(callId, { outcome, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "calls"] });
      toast.success("Call log remarks updated.");
    },
  });

  const convertOrphanCallToLead = useMutation({
    mutationFn: ({
      callId,
      fullName,
      businessName,
      email,
      serviceCategory,
      assignedToId,
    }: {
      callId: string;
      fullName: string;
      businessName: string;
      email: string;
      serviceCategory: string;
      assignedToId: string | null;
    }) => callService.convertOrphanToLead(callId, { fullName, businessName, email, serviceCategory, assignedToId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Orphan call converted to active Lead.");
    },
  });

  const createUser = useMutation({
    mutationFn: (input: { name: string; email: string; phone: string; role: UserRole }) =>
      userSettingsService.createUser(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Team member provisioned cleanly.");
    },
  });

  const updateUserPermissions = useMutation({
    mutationFn: ({ userId, role, permissions }: { userId: string; role?: UserRole; permissions?: ModuleKey[] }) =>
      userSettingsService.updateUserRoleAndPermissions(userId, { role, permissions }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "users"] });
      toast.success("Permissions updated.");
    },
  });

  const revokeUser = useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      userSettingsService.revokeUser(userId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "users"] });
      toast.success("Account suspended cleanly.");
    },
  });

  const reactivateUser = useMutation({
    mutationFn: (userId: string) => userSettingsService.reactivateUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "users"] });
      toast.success("Account reactivated cleanly.");
    },
  });

  const updateStage = useMutation({
    mutationFn: ({
      stageId,
      patch,
    }: {
      stageId: string;
      patch: Partial<Pick<PipelineStage, "name" | "colorTone" | "notifyOnEntry">>;
    }) => userSettingsService.updateStage(stageId, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "stages"] });
      toast.success("Stage updated.");
    },
  });

  const reorderStage = useMutation({
    mutationFn: ({ stageId, direction }: { stageId: string; direction: "up" | "down" }) =>
      userSettingsService.reorderStage(stageId, direction),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "stages"] });
    },
  });

  const deleteStage = useMutation({
    mutationFn: (stageId: string) => userSettingsService.deleteStage(stageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "stages"] });
      toast.success("Custom stage removed.");
    },
  });

  const saveBranding = useMutation({
    mutationFn: (settings: BrandSettings) => userSettingsService.saveBranding(settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "branding"] });
      toast.success("Branding & PWA settings saved.");
    },
  });

  const markNotificationRead = useMutation({
    mutationFn: (id: string) => userSettingsService.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "notifications"] });
    },
  });

  const markAllNotificationsRead = useMutation({
    mutationFn: () => userSettingsService.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "notifications"] });
      toast.success("All notifications marked as read.");
    },
  });

  const clearAllNotifications = useMutation({
    mutationFn: (mode: "all" | "read" = "all") => userSettingsService.clearAllNotifications(mode),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam", "notifications"] });
      if ((res?.clearedCount ?? 0) > 0) {
        toast.success(`Cleared ${res.clearedCount} notification(s).`);
      } else {
        toast.info("Notifications already clear.");
      }
    },
  });

  return {
    toggleCustomerPortal,
    updateCustomerStage,
    updatePortalProfile,
    updateTaskStatus,
    deleteTask,
    completeFollowUp,
    rescheduleFollowUp,
    updateFollowUp,
    deleteFollowUp,
    syncOverdueReminders,
    updateCallNotes,
    convertOrphanCallToLead,
    createUser,
    updateUserPermissions,
    revokeUser,
    reactivateUser,
    updateStage,
    reorderStage,
    deleteStage,
    saveBranding,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
  };
}
