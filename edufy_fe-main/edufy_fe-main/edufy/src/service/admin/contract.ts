import { authenticatedApi } from "../api";
import type { BaseResponse } from "@/src/type/response";
import type {
  AdminContractApprovePayload,
  AdminContractCreatePayload,
  AdminContractDetail,
  AdminContractStatus,
  AdminContractRejectPayload,
  AdminContractReopenPayload,
  AdminContractRenewPayload,
  AdminContractSearchParams,
  AdminContractSubmitPayload,
  AdminContractSummary,
  AdminContractUpdatePayload,
  ContractTemplateOption,
  ContractTimelineEntry,
  ContractVersionCreatePayload,
  ContractVersionView,
  ContractHistoryEntry,
  PageResponse,
} from "@/src/type/admin/contract";

const ADMIN_CONTRACTS_PATH = "/v1/admin/contracts";

const buildSearchParams = (params: AdminContractSearchParams) => {
  const searchParams = new URLSearchParams();

  if (params.query) searchParams.set("q", params.query);
  if (params.counterpartyId) searchParams.set("counterpartyId", params.counterpartyId);
  if (params.tag && params.tag.length > 0) {
    params.tag.forEach((tag) => searchParams.append("tag", tag));
  }
  if (typeof params.renewable === "boolean") {
    searchParams.set("renewable", params.renewable ? "true" : "false");
  }
  if (params.statuses && params.statuses.length > 0) {
    params.statuses.forEach((status) => searchParams.append("status", status));
  }
  if (params.effectiveFrom) searchParams.set("effectiveFrom", params.effectiveFrom);
  if (params.effectiveTo) searchParams.set("effectiveTo", params.effectiveTo);
  if (params.expiresFrom) searchParams.set("expiresFrom", params.expiresFrom);
  if (params.expiresTo) searchParams.set("expiresTo", params.expiresTo);
  if (params.updatedFrom) searchParams.set("updatedFrom", params.updatedFrom);
  if (params.updatedTo) searchParams.set("updatedTo", params.updatedTo);

  searchParams.set("page", String(Math.max(params.page ?? 0, 0)));
  searchParams.set("size", String(Math.max(params.size ?? 20, 1)));
  searchParams.set("sort", params.sort ?? "lastModifiedDate,DESC");

  return searchParams;
};

const defaultPageResponse = <T>(): PageResponse<T> => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: 0,
  size: 0,
});

const getDataOrThrow = <T>(response: BaseResponse<T>): T => {
  if (response.data == null) {
    throw new Error(response.message ?? "Không nhận được dữ liệu từ máy chủ");
  }
  return response.data;
};

const extractErrorMessage = (error: any): string | null => {
  // Ưu tiên BaseResponse từ BE
  if (error?.response?.data) {
    const payload = error.response.data;
    if (typeof (payload as BaseResponse<unknown>)?.message === "string") {
      return (payload as BaseResponse<unknown>).message;
    }
    if (typeof (payload as any)?.message === "string") {
      return (payload as any).message;
    }
    if (typeof (payload as any)?.metadata?.message === "string") {
      return (payload as any).metadata.message;
    }
  }

  if (error?.response?.data) {
    const payload = error.response.data;
    if (payload instanceof ArrayBuffer) {
      try {
        const decoded = new TextDecoder("utf-8").decode(payload);
        try {
          const parsed = JSON.parse(decoded);
          if (parsed?.message) return parsed.message as string;
          if (parsed?.metadata?.message) return parsed.metadata.message as string;
        } catch {
          // ignore parse
        }
        if (decoded?.trim()?.length) return decoded;
      } catch {
        try {
          const decoded = new TextDecoder("utf-8").decode(payload);
          if (decoded?.trim()?.length) return decoded;
        } catch {
          /* ignore */
        }
      }
    }
    if (typeof payload === "string") {
      try {
        const parsed = JSON.parse(payload);
        if (parsed?.message) return parsed.message as string;
        if (parsed?.metadata?.message) return parsed.metadata.message as string;
      } catch {
        if (payload.trim().length > 0) {
          return payload;
        }
      }
    }
  }
  if (typeof error?.message === "string") {
    return error.message;
  }
  return null;
};

export const adminContractService = {
  async searchContracts(params: AdminContractSearchParams) {
    const searchParams = buildSearchParams(params);
    const res = await authenticatedApi.get<BaseResponse<PageResponse<AdminContractSummary>>>(
      `${ADMIN_CONTRACTS_PATH}?${searchParams.toString()}`,
    );
    return res.data.data ?? defaultPageResponse<AdminContractSummary>();
  },

  async getContract(contractId: string) {
    const res = await authenticatedApi.get<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}`,
    );
    return getDataOrThrow(res.data);
  },

  async listTemplates() {
    const res = await authenticatedApi.get<BaseResponse<ContractTemplateOption[]>>(
      `${ADMIN_CONTRACTS_PATH}/templates`,
    );
    return getDataOrThrow(res.data);
  },

  async createContract(payload: AdminContractCreatePayload) {
    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      ADMIN_CONTRACTS_PATH,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async renewContract(contractId: string, payload: AdminContractRenewPayload) {
    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/renew`,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async updateContract(contractId: string, payload: AdminContractUpdatePayload) {
    const res = await authenticatedApi.patch<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}`,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async submitContract(contractId: string, payload: AdminContractSubmitPayload) {
    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/submit`,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async approveContract(contractId: string, payload: AdminContractApprovePayload) {
    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/approve`,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async rejectContract(contractId: string, payload: AdminContractRejectPayload) {
    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/reject`,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async reopenContract(contractId: string, payload: AdminContractReopenPayload) {
    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/reopen`,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async listVersions(contractId: string) {
    const res = await authenticatedApi.get<BaseResponse<ContractVersionView[]>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/versions`,
    );
    return res.data.data ?? [];
  },

  async getVersion(contractId: string, versionId: string) {
    const res = await authenticatedApi.get<BaseResponse<ContractVersionView>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/versions/${versionId}`,
    );
    return getDataOrThrow(res.data);
  },

  async createVersion(contractId: string, payload: ContractVersionCreatePayload) {
    const res = await authenticatedApi.post<BaseResponse<ContractVersionView>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/versions`,
      payload,
    );
    return getDataOrThrow(res.data);
  },

  async lockVersion(contractId: string, versionId: string) {
    const res = await authenticatedApi.post<BaseResponse<ContractVersionView>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/versions/${versionId}/lock`,
    );
    return getDataOrThrow(res.data);
  },

  async timeline(contractId: string) {
    const res = await authenticatedApi.get<BaseResponse<ContractTimelineEntry[]>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/timeline`,
    );
    return res.data.data ?? [];
  },

  async history(contractId: string) {
    const res = await authenticatedApi.get<BaseResponse<ContractHistoryEntry[]>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/history`,
    );
    return res.data.data ?? [];
  },

  async downloadDraftPdf(contractId: string) {
    try {
      const res = await authenticatedApi.get<ArrayBuffer>(`/contracts/draft/${contractId}`, {
        responseType: "arraybuffer",
      });
      return res.data;
    } catch (error: any) {
      const message = extractErrorMessage(error);
      if (message) {
        throw new Error(message);
      }
      throw error;
    }
  },

  async downloadSignedPdf(contractId: string) {
    try {
      const res = await authenticatedApi.get<ArrayBuffer>(`/contracts/get-signed-contract`, {
        params: { contractId },
        responseType: "arraybuffer",
      });
      return res.data;
    } catch (error: any) {
      const message = extractErrorMessage(error);
      if (message) {
        throw new Error(message);
      }
      throw error;
    }
  },

  async getPreviewHtml(contractId: string) {
    const res = await authenticatedApi.get<string>(`/contracts/preview/${contractId}`, {
      responseType: "text",
    });
    return res.data;
  },

  async updateStatus(contractId: string, status: AdminContractStatus, reason?: string) {
    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/status`,
      { status, reason },
    );
    return getDataOrThrow(res.data);
  },

  async signWithSignature(contractId: string, file: File, signerRole = "PARTY_B_TUTOR") {
    const formData = new FormData();
    formData.append("signatureFile", file);
    formData.append("signerRole", signerRole);

    const res = await authenticatedApi.post<BaseResponse<AdminContractDetail>>(
      `${ADMIN_CONTRACTS_PATH}/${contractId}/sign`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );
    return getDataOrThrow(res.data);
  },
};

export default adminContractService;
