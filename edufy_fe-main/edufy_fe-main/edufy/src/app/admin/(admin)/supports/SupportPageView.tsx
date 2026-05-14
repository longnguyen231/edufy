"use client"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import SupportTable from "@/src/component/admin/support/SupportTable"

const SupportPageView = () => {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Hỗ trợ" />
      <SupportTable />
    </div>
  )
}

export default SupportPageView
