import type { Metadata } from "next"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import AdminUserTable from "@/src/component/admin/account/AdminUserTable"

export const metadata: Metadata = {
  title: "Quản lý tài khoản | Edufy",
  description: "Theo dõi tài khoản nội bộ được cấp quyền admin",
}

export default function AdminAccountsPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Tài khoản admin" />
      <AdminUserTable />
    </div>
  )
}
