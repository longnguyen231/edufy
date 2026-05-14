import type { Metadata } from "next"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import StudentDetailView from "@/src/component/admin/student/StudentDetailView"

export const metadata: Metadata = {
  title: "Chi tiết học viên | Edufy Admin",
  description: "Theo dõi hồ sơ học viên, số liệu học tập và cập nhật thông tin nhanh chóng.",
}

export default function AdminStudentDetailPage({ params }: { params: { studentId: string } }) {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Chi tiết học viên" />
      <StudentDetailView studentId={params.studentId} />
    </div>
  )
}
