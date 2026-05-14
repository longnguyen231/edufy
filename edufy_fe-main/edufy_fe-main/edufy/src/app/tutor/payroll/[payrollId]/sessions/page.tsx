import type { Metadata } from "next"
import { notFound } from "next/navigation"

import TutorPayrollSessionsView from "@/src/component/tutor/TutorPayrollSessionsView"

export const metadata: Metadata = {
  title: "Buổi học trong kỳ lương | Edufy Tutor",
  description: "Theo dõi các buổi học đã hoàn thành cho một kỳ lương.",
}

type PageProps = {
  params: {
    payrollId?: string
  }
}

const TutorPayrollSessionsPage = ({ params }: PageProps) => {
  const payrollId = params.payrollId?.trim()
  if (!payrollId) {
    notFound()
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-orange-100 py-12">
      <TutorPayrollSessionsView payrollId={payrollId} />
    </main>
  )
}

export default TutorPayrollSessionsPage
