"use client";

import { useState } from "react";

import TransactionDetailDrawer from "@/src/component/admin/transactions/TransactionDetailDrawer";
import TransactionTable from "@/src/component/admin/transactions/TransactionTable";
import { useAdminTransactionStream } from "@/src/hook/admin/useTransactionStream";
import type { AdminTransactionSummary } from "@/src/type/admin/transaction";

const TransactionsPageView = () => {
  const [selectedTransaction, setSelectedTransaction] = useState<AdminTransactionSummary | null>(null);
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  useAdminTransactionStream();

  const handleSelectTransaction = (transaction: AdminTransactionSummary) => {
    setSelectedTransaction(transaction);
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setSelectedTransaction(null);
  };

  return (
    <div className="space-y-6">
      <TransactionTable onSelectTransaction={handleSelectTransaction} />
      <TransactionDetailDrawer transaction={selectedTransaction} isOpen={isDrawerOpen} onClose={handleCloseDrawer} />
    </div>
  );
};

export default TransactionsPageView;
