import { authenticatedApi } from "../api";
import type { BaseResponse } from "@/src/type/response";
import type {
  AdminTransactionListResponse,
  AdminTransactionSearchParams,
  AdminTransactionSummary,
  AdminTransactionDetail,
} from "@/src/type/admin/transaction";
import type { PageResponse } from "@/src/type/admin/session";
import { exportFile, buildTimestampedName } from "@/src/util/exportFile";

const buildTransactionSearchParams = (params: AdminTransactionSearchParams = {}) => {
  const search = new URLSearchParams();
  const page = params.page ?? 0;
  const size = params.size ?? 20;
  search.set("page", String(page));
  search.set("size", String(size));
  if (params.sort) {
    search.set("sort", params.sort);
  }
  if (params.keyword?.trim()) {
    search.set("keyword", params.keyword.trim());
  }
  params.statuses?.forEach((status) => {
    if (status?.trim()) {
      search.append("statuses", status.trim());
    }
  });
  if (params.amountFrom != null) {
    search.set("amountFrom", String(params.amountFrom));
  }
  if (params.amountTo != null) {
    search.set("amountTo", String(params.amountTo));
  }
  if (params.createdFrom?.trim()) {
    search.set("createdFrom", params.createdFrom.trim());
  }
  if (params.createdTo?.trim()) {
    search.set("createdTo", params.createdTo.trim());
  }
  return search;
};

const emptyPage = <T>(page = 0, size = 20): PageResponse<T> => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page,
  size,
});

const getAdminTransactions = async (
  params: AdminTransactionSearchParams = {},
): Promise<PageResponse<AdminTransactionSummary>> => {
  const search = buildTransactionSearchParams(params);
  const response = await authenticatedApi.get<BaseResponse<AdminTransactionListResponse>>(
    `/v1/admin/transactions?${search.toString()}`,
  );
  return response.data.data ?? emptyPage<AdminTransactionSummary>(params.page, params.size);
};

const transactionAdminService = {
  getAdminTransactions,

  async getAdminTransactionDetail(id: string): Promise<AdminTransactionDetail> {
    const trimmedId = id?.trim();
    if (!trimmedId) throw new Error("Thiếu mã giao dịch.");
    const res = await authenticatedApi.get<BaseResponse<AdminTransactionDetail>>(
      `/v1/admin/transactions/${trimmedId}`,
    );
    if (!res.data.data) throw new Error("Không tìm thấy giao dịch.");
    return res.data.data;
  },

  async confirmTransaction(id: string): Promise<AdminTransactionDetail> {
    const trimmedId = id?.trim();
    if (!trimmedId) throw new Error("Thiếu mã giao dịch.");
    const res = await authenticatedApi.patch<BaseResponse<AdminTransactionDetail>>(
      `/v1/admin/transactions/${trimmedId}/confirm`,
    );
    if (!res.data.data) throw new Error("Không thể xác nhận giao dịch.");
    return res.data.data;
  },

  async exportTransactions(params: AdminTransactionSearchParams = {}) {
    const search = buildTransactionSearchParams(params);
    const filename = buildTimestampedName("transactions");
    await exportFile("/v1/admin/transactions/export", search, filename);
  },
};

export default transactionAdminService;
