import type { Metadata } from "next"

import GradeTable from "@/src/component/admin/grade/GradeTable"
import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"

export const metadata: Metadata = {
  title: "Quản lý khối lớp | Edufy Admin",
}

const AdminGradesPage = () => {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Khối lớp" />
      <GradeTable />
    </div>
  )
}

export default AdminGradesPage
