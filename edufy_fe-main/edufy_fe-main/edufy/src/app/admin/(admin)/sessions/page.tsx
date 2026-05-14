import type { Metadata } from "next";

import SessionsPageView from "./SessionsPageView";

export const metadata: Metadata = {
  title: "Quản lý lịch học | Edufy Admin",
  description: "Theo dõi lịch học, tiến độ và thanh toán giữa học viên và gia sư.",
};

const SessionsPage = () => {
  return <SessionsPageView />;
};

export default SessionsPage;
