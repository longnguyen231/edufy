import type { Metadata } from "next";

import OrdersPageView from "./OrdersPageView";

export const metadata: Metadata = {
  title: "Quản lý đơn hàng | Edufy Admin",
  description: "Theo dõi đơn thanh toán, trạng thái và các giao dịch liên quan.",
};

const OrdersPage = () => {
  return <OrdersPageView />;
};

export default OrdersPage;
