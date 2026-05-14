import type { Metadata } from "next"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import StudentListView from "@/src/component/admin/student/StudentListView"

export const metadata: Metadata = {
  title: "Quản lý học viên | Edufy Admin",
  description: "Tìm kiếm, lọc và cập nhật học viên đang hoạt động trên nền tảng.",
}

export default function AdminStudentListPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Học viên" />
      <StudentListView />
    </div>
  )
}
