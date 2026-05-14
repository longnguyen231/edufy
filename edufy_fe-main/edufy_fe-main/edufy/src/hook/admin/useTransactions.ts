import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import transactionAdminService from "@/src/service/admin/transaction";
import type {
  AdminTransactionSearchParams,
  AdminTransactionSummary,
  AdminTransactionDetail,
} from "@/src/type/admin/transaction";
import type { PageResponse } from "@/src/type/admin/session";

export const ADMIN_TRANSACTION_KEY = "admin-transactions";

export const useAdminTransactions = (params: AdminTransactionSearchParams) => {
  return useQuery<PageResponse<AdminTransactionSummary>>({
    queryKey: [ADMIN_TRANSACTION_KEY, params],
    queryFn: () => transactionAdminService.getAdminTransactions(params),
    // Giữ dữ liệu cũ trong lúc fetch trang mới để tránh nháy rỗng
    placeholderData: (previousData) => previousData,
  });
};

export const useAdminTransactionDetail = (id?: string) => {
  return useQuery<AdminTransactionDetail>({
    queryKey: ["admin-transaction-detail", id],
    queryFn: () => transactionAdminService.getAdminTransactionDetail(id!),
    enabled: Boolean(id),
  });
};

export const useConfirmTransaction = (id?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => {
      if (!id) throw new Error("Thiếu mã giao dịch.");
      return transactionAdminService.confirmTransaction(id);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-transaction-detail", id] }),
        queryClient.invalidateQueries({ queryKey: [ADMIN_TRANSACTION_KEY] }),
      ]);
    },
  });
};

export const useExportTransactions = (params: AdminTransactionSearchParams) => {
  return useMutation({
    mutationFn: () => transactionAdminService.exportTransactions(params),
  });
};
