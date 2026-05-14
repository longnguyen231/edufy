import type { Metadata } from "next"

import TutorListView from "@/src/component/admin/tutor/TutorListView"
import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"

export const metadata: Metadata = {
  title: "Danh sách gia sư | Edufy Admin",
  description: "Quản lý danh sách gia sư và chuyển tới trang đối soát từng người.",
}

export default function AdminTutorListPage() {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Gia sư" />
      <TutorListView />
    </div>
  )
}
