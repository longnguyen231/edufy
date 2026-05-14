import type { Metadata } from "next"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import AdminProfilePanel from "@/src/component/admin/account/AdminProfilePanel"

export const metadata: Metadata = {
  title: "Hồ sơ quản trị | Edufy",
  description: "Xem và cập nhật thông tin tài khoản admin",
}

const AdminProfilePage = () => {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Hồ sơ admin" />
      <AdminProfilePanel />
    </div>
  )
}

export default AdminProfilePage
