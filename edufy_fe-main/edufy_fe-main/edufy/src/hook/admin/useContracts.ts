import { useMemo } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import adminContractService from "@/src/service/admin/contract";
import type {
  AdminContractApprovePayload,
  AdminContractDetail,
  AdminContractReopenPayload,
  AdminContractRejectPayload,
  AdminContractSearchParams,
  AdminContractSummary,
  AdminContractStatus,
  ContractHistoryEntry,
  ContractTimelineEntry,
  ContractVersionView,
  PageResponse,
} from "@/src/type/admin/contract";

const contractQueryKeys = {
  all: ["admin-contracts"] as const,
  list: (serializedParams: string) => [...contractQueryKeys.all, "list", serializedParams] as const,
  detail: (contractId: string) => [...contractQueryKeys.all, "detail", contractId] as const,
  versions: (contractId: string) => [...contractQueryKeys.all, "versions", contractId] as const,
  timeline: (contractId: string) => [...contractQueryKeys.all, "timeline", contractId] as const,
  history: (contractId: string) => [...contractQueryKeys.all, "history", contractId] as const,
};

const serializeSearchParams = (params: AdminContractSearchParams) => {
  const normalized = {
    query: params.query ?? "",
    counterpartyId: params.counterpartyId ?? "",
    tag: params.tag?.slice().sort().join(",") ?? "",
    renewable: typeof params.renewable === "boolean" ? String(params.renewable) : "",
    statuses: params.statuses?.slice().sort().join(",") ?? "",
    effectiveFrom: params.effectiveFrom ?? "",
    effectiveTo: params.effectiveTo ?? "",
    expiresFrom: params.expiresFrom ?? "",
    expiresTo: params.expiresTo ?? "",
    updatedFrom: params.updatedFrom ?? "",
    updatedTo: params.updatedTo ?? "",
    page: params.page ?? 0,
    size: params.size ?? 20,
    sort: params.sort ?? "lastModifiedDate,DESC",
  };
  return JSON.stringify(normalized);
};

export const useContracts = (params: AdminContractSearchParams) => {
  const normalizedParams = useMemo(() => {
    // keep a stable object so queryKey/queryFn don't thrash on identical values
    const sortedTags = params.tag ? [...params.tag].sort() : undefined;
    const sortedStatuses = params.statuses ? [...params.statuses].sort() : undefined;
    return {
      query: params.query ?? "",
      counterpartyId: params.counterpartyId ?? "",
      tag: sortedTags,
      renewable: typeof params.renewable === "boolean" ? params.renewable : undefined,
      statuses: sortedStatuses,
      effectiveFrom: params.effectiveFrom ?? undefined,
      effectiveTo: params.effectiveTo ?? undefined,
      expiresFrom: params.expiresFrom ?? undefined,
      expiresTo: params.expiresTo ?? undefined,
      updatedFrom: params.updatedFrom ?? undefined,
      updatedTo: params.updatedTo ?? undefined,
      page: params.page ?? 0,
      size: params.size ?? 20,
      sort: params.sort ?? "lastModifiedDate,DESC",
    } satisfies AdminContractSearchParams;
  }, [
    params.counterpartyId,
    params.renewable,
    params.effectiveFrom,
    params.effectiveTo,
    params.expiresFrom,
    params.expiresTo,
    params.page,
    params.query,
    params.size,
    params.sort,
    params.tag,
    params.statuses,
    params.updatedFrom,
    params.updatedTo,
  ]);

  const serializedParams = useMemo(() => serializeSearchParams(normalizedParams), [normalizedParams]);

  return useQuery<PageResponse<AdminContractSummary>>({
    queryKey: contractQueryKeys.list(serializedParams),
    queryFn: () => adminContractService.searchContracts(normalizedParams),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
};

export const useContractDetail = (contractId?: string) => {
  return useQuery<AdminContractDetail>({
    queryKey: contractId ? contractQueryKeys.detail(contractId) : contractQueryKeys.detail("placeholder"),
    queryFn: () => adminContractService.getContract(contractId!),
    enabled: Boolean(contractId),
    staleTime: 30_000,
  });
};

export const useContractVersions = (contractId?: string) => {
  return useQuery<ContractVersionView[]>({
    queryKey: contractId ? contractQueryKeys.versions(contractId) : contractQueryKeys.versions("placeholder"),
    queryFn: () => adminContractService.listVersions(contractId!),
    enabled: Boolean(contractId),
    placeholderData: [],
  });
};

export const useContractTimeline = (contractId?: string) => {
  return useQuery<ContractTimelineEntry[]>({
    queryKey: contractId ? contractQueryKeys.timeline(contractId) : contractQueryKeys.timeline("placeholder"),
    queryFn: () => adminContractService.timeline(contractId!),
    enabled: Boolean(contractId),
    placeholderData: [],
  });
};

export const useContractHistory = (contractId?: string) => {
  return useQuery<ContractHistoryEntry[]>({
    queryKey: contractId ? contractQueryKeys.history(contractId) : contractQueryKeys.history("placeholder"),
    queryFn: () => adminContractService.history(contractId!),
    enabled: Boolean(contractId),
    placeholderData: [],
    staleTime: 60_000,
  });
};

const invalidateContractQueries = async (
  queryClient: ReturnType<typeof useQueryClient>,
  contractId?: string,
) => {
  const tasks: Array<Promise<unknown>> = [
    queryClient.invalidateQueries({ queryKey: contractQueryKeys.all }),
  ];

  if (contractId) {
    tasks.push(
      queryClient.invalidateQueries({ queryKey: contractQueryKeys.detail(contractId) }),
      queryClient.invalidateQueries({ queryKey: contractQueryKeys.versions(contractId) }),
      queryClient.invalidateQueries({ queryKey: contractQueryKeys.timeline(contractId) }),
      queryClient.invalidateQueries({ queryKey: contractQueryKeys.history(contractId) }),
    );
  }

  await Promise.all(tasks);
};

type SubmitParams = {
  versionId: string;
  message?: string;
};

type ApproveParams = Pick<AdminContractApprovePayload, "comment">;
type RejectParams = Pick<AdminContractRejectPayload, "reason">;
type ReopenParams = Pick<AdminContractReopenPayload, "note">;

export const useContractWorkflowActions = (contractId?: string) => {
  const queryClient = useQueryClient();

  const ensureContractId = () => {
    if (!contractId) {
      throw new Error("Không xác định được hợp đồng hiện tại.");
    }
  };

  const submitMutation = useMutation({
    mutationFn: async ({ versionId, message }: SubmitParams) => {
      ensureContractId();
      return adminContractService.submitContract(contractId!, {
        versionId,
        message,
      });
    },
    onSuccess: async () => {
      await invalidateContractQueries(queryClient, contractId);
      toast.success("Đã gửi hợp đồng lên duyệt.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể gửi duyệt hợp đồng.";
      toast.error(message);
    },
  });

  const approveMutation = useMutation({
    mutationFn: async ({ comment }: ApproveParams) => {
      ensureContractId();
      return adminContractService.approveContract(contractId!, {
        comment,
      });
    },
    onSuccess: async () => {
      await invalidateContractQueries(queryClient, contractId);
      toast.success("Hợp đồng đã được phê duyệt.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể phê duyệt hợp đồng.";
      toast.error(message);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ reason }: RejectParams) => {
      ensureContractId();
      return adminContractService.rejectContract(contractId!, {
        reason,
      });
    },
    onSuccess: async () => {
      await invalidateContractQueries(queryClient, contractId);
      toast.success("Đã từ chối hợp đồng.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể từ chối hợp đồng.";
      toast.error(message);
    },
  });

  const reopenMutation = useMutation({
    mutationFn: async ({ note }: ReopenParams) => {
      ensureContractId();
      return adminContractService.reopenContract(contractId!, {
        note,
      });
    },
    onSuccess: async () => {
      await invalidateContractQueries(queryClient, contractId);
      toast.success("Đã mở lại hợp đồng về trạng thái nháp.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể mở lại hợp đồng.";
      toast.error(message);
    },
  });

  const lockVersionMutation = useMutation({
    mutationFn: async (versionId: string) => {
      ensureContractId();
      return adminContractService.lockVersion(contractId!, versionId);
    },
    onSuccess: async () => {
      await invalidateContractQueries(queryClient, contractId);
      toast.success("Đã khóa phiên bản hợp đồng.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể khóa phiên bản.";
      toast.error(message);
    },
  });

  const changeStatusMutation = useMutation({
    mutationFn: async ({ status, reason }: { status: AdminContractStatus; reason?: string }) => {
      ensureContractId();
      return adminContractService.updateStatus(contractId!, status, reason);
    },
    onSuccess: async () => {
      await invalidateContractQueries(queryClient, contractId);
      toast.success("Đã cập nhật trạng thái hợp đồng.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật trạng thái.";
      toast.error(message);
    },
  });

  return {
    submitMutation,
    approveMutation,
    rejectMutation,
    reopenMutation,
    lockVersionMutation,
    changeStatusMutation,
  };
};
