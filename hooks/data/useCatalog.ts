"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib";
import type {
  LeadSourceFormValues,
  LeadSubSourceFormValues,
  ServiceCategoryFormValues,
  TaxServiceFormValues,
} from "@/lib/validations";
import { catalogService, leadService } from "@/services";
import type { LeadSourceConfig, ServiceCategoryConfig, TaxServiceConfig } from "@/types";

export function useServiceCategoriesQuery() {
  return useQuery({
    queryKey: ["taxbeam", "service-categories"],
    queryFn: () => catalogService.listCategories(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useTaxServicesQuery() {
  return useQuery({
    queryKey: ["taxbeam", "tax-services"],
    queryFn: () => catalogService.listServices(),
    staleTime: 1000 * 60 * 5,
  });
}

export function useCatalogMutations() {
  const queryClient = useQueryClient();

  const createCategory = useMutation({
    mutationFn: (input: ServiceCategoryFormValues) => catalogService.createCategory(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Service category added.");
    },
  });

  const updateCategory = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<Pick<ServiceCategoryConfig, "name" | "code" | "description" | "active">>;
    }) => catalogService.updateCategory(id, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Category updated.");
    },
  });

  const toggleCategory = useMutation({
    mutationFn: (id: string) => catalogService.toggleCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Category availability updated.");
    },
  });

  const reorderCategory = useMutation({
    mutationFn: ({ id, direction }: { id: string; direction: "up" | "down" }) =>
      catalogService.reorderCategory(id, direction),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
    },
  });

  const deleteCategory = useMutation({
    mutationFn: (id: string) => catalogService.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Category removed.");
    },
  });

  const createService = useMutation({
    mutationFn: (input: TaxServiceFormValues) => catalogService.createService(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Tax service added.");
    },
  });

  const updateService = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<Pick<TaxServiceConfig, "categoryId" | "name" | "code" | "defaultFeeInr" | "active">>;
    }) => catalogService.updateService(id, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Service updated.");
    },
  });

  const toggleService = useMutation({
    mutationFn: (id: string) => catalogService.toggleService(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Service availability updated.");
    },
  });

  const deleteService = useMutation({
    mutationFn: (id: string) => catalogService.deleteService(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Service removed.");
    },
  });

  const updateLeadSource = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string;
      patch: Partial<Pick<LeadSourceConfig, "name" | "code" | "colorHex" | "active">>;
    }) => leadService.updateSource(id, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Lead source updated.");
    },
  });

  const deleteLeadSource = useMutation({
    mutationFn: (id: string) => leadService.deleteSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Lead source removed.");
    },
  });

  const createSubSource = useMutation({
    mutationFn: (input: LeadSubSourceFormValues) => leadService.createSubSource(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Sub-source added cleanly.");
    },
  });

  const toggleSubSource = useMutation({
    mutationFn: (id: string) => leadService.toggleSubSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Sub-source status updated.");
    },
  });

  const deleteSubSource = useMutation({
    mutationFn: (id: string) => leadService.deleteSubSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxbeam"] });
      toast.success("Sub-source removed.");
    },
  });

  return {
    createCategory,
    updateCategory,
    toggleCategory,
    reorderCategory,
    deleteCategory,
    createService,
    updateService,
    toggleService,
    deleteService,
    updateLeadSource,
    deleteLeadSource,
    createSubSource,
    toggleSubSource,
    deleteSubSource,
  };
}
