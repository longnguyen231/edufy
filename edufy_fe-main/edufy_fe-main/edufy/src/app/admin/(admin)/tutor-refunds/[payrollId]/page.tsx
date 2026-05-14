import type { Metadata } from "next"
import { notFound } from "next/navigation"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import TutorPayrollDetailView from "@/src/component/admin/payroll/TutorPayrollDetailView"

export const metadata: Metadata = {
  title: "Chi tiết hoàn tiền cho gia sư | Edufy Admin",
  description: "Theo dõi các buổi học và chứng từ của bảng lương gia sư.",
}

type PageProps = {
  params: {
    payrollId: string
  }
}

const AdminTutorPayrollDetailPage = ({ params }: PageProps) => {
  const payrollId = decodeURIComponent(params.payrollId ?? "").trim()
  if (!payrollId) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Chi tiết hoàn tiền cho gia sư" />
      <TutorPayrollDetailView payrollId={payrollId} />
    </div>
  )
}

export default AdminTutorPayrollDetailPage
