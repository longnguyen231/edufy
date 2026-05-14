import type { Metadata } from "next"

import TutorPayrollList from "@/src/component/tutor/TutorPayrollList"

export const metadata: Metadata = {
  title: "Xem lương | Edufy Tutor",
  description: "Danh sách các kỳ lương đã yêu cầu chuyển khoản.",
}

const TutorPayrollListPage = () => {
  return (
    <main className="min-h-screen bg-gradient-to-b from-white via-orange-50 to-white py-16">
      <TutorPayrollList />
    </main>
  )
}

export default TutorPayrollListPage
