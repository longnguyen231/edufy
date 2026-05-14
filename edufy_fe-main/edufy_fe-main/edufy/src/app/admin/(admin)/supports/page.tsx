import type { Metadata } from "next"

import SupportPageView from "./SupportPageView"

export const metadata: Metadata = {
  title: "Quản lý hỗ trợ | Edufy Admin",
  description: "Theo dõi và xử lý yêu cầu hỗ trợ từ học viên, gia sư và khách vãng lai",
}

const AdminSupportPage = () => {
  return <SupportPageView />
}

export default AdminSupportPage
