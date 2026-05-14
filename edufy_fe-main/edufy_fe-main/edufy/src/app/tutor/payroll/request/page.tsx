import type { Metadata } from "next"

import TutorPayrollRequestForm from "@/src/component/tutor/TutorPayrollRequestForm"

export const metadata: Metadata = {
  title: "Làm đơn nhận lương | Edufy Tutor",
  description: "Tạo yêu cầu chuyển khoản kỳ lương cho gia sư.",
}

const TutorPayrollRequestPage = () => {
  return (
    <main className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-orange-100 py-16">
      <TutorPayrollRequestForm />
    </main>
  )
}

export default TutorPayrollRequestPage
