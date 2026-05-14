import type { Metadata } from "next"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import TutorDetailView from "@/src/component/admin/tutor/TutorDetailView"

export const metadata: Metadata = {
  title: "Chi tiết gia sư | Edufy Admin",
  description: "Theo dõi hồ sơ gia sư, số liệu hoạt động và thực hiện các hành động quản trị.",
}

export default function AdminTutorDetailPage({ params }: { params: { tutorId: string } }) {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Chi tiết gia sư" />
      <TutorDetailView tutorId={params.tutorId} />
    </div>
  )
}
