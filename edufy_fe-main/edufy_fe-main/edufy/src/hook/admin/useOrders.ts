import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import orderService, {
  type AdminOrderReconcilePayload,
  type AdminOrderSearchParams,
} from "@/src/service/order";
import type { PageResponse } from "@/src/type/admin/session";
import type { AdminOrderDetail, AdminOrderSummary } from "@/src/type/admin/order";
import type { AdminTransactionSummary } from "@/src/type/admin/transaction";

const ORDER_LIST_KEY = "admin-orders";
const ORDER_DETAIL_KEY = "admin-order-detail";
const ORDER_TX_KEY = "admin-order-transactions";

export const useAdminOrderList = (params: AdminOrderSearchParams) => {
  return useQuery<PageResponse<AdminOrderSummary>>({
    queryKey: [ORDER_LIST_KEY, params],
    queryFn: () => orderService.getOrdersAdmin(params),
    placeholderData: keepPreviousData,
  });
};

export const useAdminOrderDetail = (orderId?: string | null) => {
  return useQuery<AdminOrderDetail>({
    queryKey: [ORDER_DETAIL_KEY, orderId],
    queryFn: () => orderService.getOrderDetailAdmin(orderId!.trim()),
    enabled: Boolean(orderId?.trim()),
  });
};

export const useAdminOrderTransactions = (orderId?: string | null) => {
  return useQuery<AdminTransactionSummary[]>({
    queryKey: [ORDER_TX_KEY, orderId],
    queryFn: () => orderService.getOrderTransactionsAdmin(orderId!.trim()),
    enabled: Boolean(orderId?.trim()),
  });
};

type ReconcileVariables = {
  orderId: string;
  payload: AdminOrderReconcilePayload;
};

export const useReconcileOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, payload }: ReconcileVariables) =>
      orderService.reconcileOrderAdmin(orderId, payload),
    onSuccess: async () => {
      toast.success("Đã đối soát đơn hàng.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [ORDER_LIST_KEY] }),
        queryClient.invalidateQueries({ queryKey: [ORDER_DETAIL_KEY] }),
        queryClient.invalidateQueries({ queryKey: [ORDER_TX_KEY] }),
      ]);
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Không thể đối soát đơn hàng. Vui lòng thử lại.";
      toast.error(message);
    },
  });
};

export { ORDER_LIST_KEY };

export const useExportOrders = (params: AdminOrderSearchParams) => {
  return useMutation({
    mutationFn: () => orderService.exportOrdersAdmin(params),
  });
};
