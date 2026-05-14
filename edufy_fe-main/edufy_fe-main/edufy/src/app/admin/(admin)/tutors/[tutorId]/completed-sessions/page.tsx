import type { Metadata } from "next"

import TutorCompletedSessionsView from "@/src/component/admin/tutor/TutorCompletedSessionsView"
import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"

export const metadata: Metadata = {
  title: "Đối soát buổi học | Edufy Admin",
  description: "Theo dõi buổi học hoàn tất của gia sư và chuẩn bị thu tiền học phí.",
}

export default function TutorCompletedSessionsPage({
  params,
}: {
  params: { tutorId: string }
}) {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Đối soát buổi học" />
      <TutorCompletedSessionsView tutorId={params.tutorId} />
    </div>
  )
}
