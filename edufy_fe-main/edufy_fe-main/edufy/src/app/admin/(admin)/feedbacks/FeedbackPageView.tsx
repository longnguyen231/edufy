"use client"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import FeedbackTable from "@/src/component/admin/feedback/FeedbackTable"

const FeedbackPageView = () => {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Feedback" />
      <FeedbackTable />
    </div>
  )
}

export default FeedbackPageView
