import type { Metadata } from "next";

import TransactionsPageView from "./TransactionsPageView";

export const metadata: Metadata = {
  title: "Quản lý giao dịch | Edufy Admin",
  description: "Danh sách giao dịch thanh toán giữa học viên và Edufy.",
};

const TransactionsPage = () => {
  return <TransactionsPageView />;
};

export default TransactionsPage;
