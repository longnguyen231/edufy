"use client";

import { useState } from "react";

import OrderDetailDrawer from "@/src/component/admin/orders/OrderDetailDrawer";
import OrderTable from "@/src/component/admin/orders/OrderTable";
import { useAdminTransactionStream } from "@/src/hook/admin/useTransactionStream";

const OrdersPageView = () => {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  useAdminTransactionStream();

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setSelectedOrderId(null);
  };

  return (
    <div className="space-y-6">
      <OrderTable onSelectOrder={handleSelectOrder} />
      <OrderDetailDrawer orderId={selectedOrderId} isOpen={isDrawerOpen} onClose={handleCloseDrawer} />
    </div>
  );
};

export default OrdersPageView;
