import type { Metadata } from "next"
import Link from "next/link"
import { Trash2 } from "lucide-react"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import RefundListView from "@/src/component/admin/refund/RefundListView"

export const metadata: Metadata = {
  title: "Hoàn tiền cho học sinh | Edufy Admin",
  description: "Giám sát và phê duyệt các yêu cầu hoàn tiền dành cho học viên.",
}

const AdminRefundPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageBreadcrumb pageTitle="Hoàn tiền cho học sinh" />
        <Link
          href="/admin/refunds/trash"
          className="inline-flex items-center gap-2 rounded-2xl border border-rose-100 bg-white px-4 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:border-rose-200 hover:bg-rose-50"
        >
          <Trash2 className="h-4 w-4" />
          Thùng rác
        </Link>
      </div>
      <RefundListView />
    </div>
  )
}

export default AdminRefundPage
