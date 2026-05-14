import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import RefundTrashView from "@/src/component/admin/refund/RefundTrashView"

export const metadata: Metadata = {
  title: "Thùng rác hoàn tiền | Edufy Admin",
  description: "Quản lý những yêu cầu hoàn tiền đã xóa và khôi phục khi cần thiết.",
}

const RefundTrashPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageBreadcrumb pageTitle="Thùng rác hoàn tiền" />
        <Link
          href="/admin/refunds"
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách
        </Link>
      </div>
      <RefundTrashView />
    </div>
  )
}

export default RefundTrashPage
