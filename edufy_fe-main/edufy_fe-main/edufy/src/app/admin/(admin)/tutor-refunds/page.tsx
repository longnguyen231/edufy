import type { Metadata } from "next"
import Link from "next/link"
import { Trash2 } from "lucide-react"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import TutorPayrollListView from "@/src/component/admin/payroll/TutorPayrollListView"

export const metadata: Metadata = {
  title: "Hoàn tiền cho gia sư | Edufy Admin",
  description: "Theo dõi, phê duyệt và chuyển khoản cho các bảng lương/hoàn tiền của gia sư.",
}

const AdminTutorRefundPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageBreadcrumb pageTitle="Hoàn tiền cho gia sư" />
        <Link
          href="/admin/tutor-refunds/trash"
          className="inline-flex items-center gap-2 rounded-2xl border border-rose-100 bg-white px-4 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:border-rose-200 hover:bg-rose-50"
        >
          <Trash2 className="h-4 w-4" />
          Thùng rác
        </Link>
      </div>
      <TutorPayrollListView />
    </div>
  )
}

export default AdminTutorRefundPage
