import type { Metadata } from "next";

import ContractsPageView from "./ContractsPageView";

export const metadata: Metadata = {
  title: "Quản lý hợp đồng | Edufy Admin",
  description: "Theo dõi, phê duyệt và quản lý hợp đồng gia sư",
};

const ContractsPage = () => {
  return <ContractsPageView />;
};

export default ContractsPage;
