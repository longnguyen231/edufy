"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { useWebSocket } from "@/src/context/WebSocketContext";
import { useAuth } from "@/src/hook/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { ORDER_LIST_KEY } from "./useOrders";
import { ADMIN_TRANSACTION_KEY } from "./useTransactions";

type TransactionMessage = {
  status?: string;
  transactionCode?: string;
  message?: string;
};

export const useAdminTransactionStream = () => {
  const { connected, subscribe } = useWebSocket();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!connected || !isAuthenticated) {
      return;
    }

    const unsubscribe = subscribe<TransactionMessage>("/user/queue/transaction", (payload) => {
      toast.info(`Cập nhật giao dịch ${payload.transactionCode ?? ""}`, {
        description: payload.message ?? payload.status ?? "",
      });
      queryClient.invalidateQueries({ queryKey: [ORDER_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: [ADMIN_TRANSACTION_KEY] });
    });

    return () => {
      unsubscribe?.();
    };
  }, [connected, isAuthenticated, subscribe, queryClient]);
};

export { useAdminTransactionStream as default };
