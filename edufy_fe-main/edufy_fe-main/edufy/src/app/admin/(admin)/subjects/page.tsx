import type { Metadata } from "next"

import SubjectTable from "@/src/component/admin/subject/SubjectTable"
import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"

export const metadata: Metadata = {
  title: "Quản lý môn học | Edufy Admin",
}

const AdminSubjectsPage = () => {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Môn học" />
      <SubjectTable />
    </div>
  )
}

export default AdminSubjectsPage
