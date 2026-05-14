import type { Metadata } from "next";

import NewsPageView from "./NewsPageView";

export const metadata: Metadata = {
  title: "Quản lý tin tức | Edufy Admin",
};

const AdminNewsPage = () => {
  return <NewsPageView />;
};

export default AdminNewsPage;
