import type { Metadata } from "next"

import TutorMonthlySessionsView from "@/src/component/tutor/TutorMonthlySessionsView"

export const metadata: Metadata = {
  title: "Chi tiết buổi học theo tháng | Edufy Tutor",
  description: "Xem chi tiết các buổi học đóng góp vào thu nhập hàng tháng của gia sư.",
}

interface TutorMonthlySessionsPageProps {
  searchParams?: Record<string, string | string[] | undefined>
}

const TutorMonthlySessionsPage = ({ searchParams }: TutorMonthlySessionsPageProps) => {
  const rawMonth = searchParams?.month
  const rawYear = searchParams?.year

  const month = Array.isArray(rawMonth) ? rawMonth[0] : rawMonth
  const year = Array.isArray(rawYear) ? rawYear[0] : rawYear

  const parsedMonth = month ? Number(month) : undefined
  const parsedYear = year ? Number(year) : undefined

  const safeMonth = typeof parsedMonth === "number" && Number.isFinite(parsedMonth) ? parsedMonth : undefined
  const safeYear = typeof parsedYear === "number" && Number.isFinite(parsedYear) ? parsedYear : undefined

  return <TutorMonthlySessionsView month={safeMonth} year={safeYear} />
}

export default TutorMonthlySessionsPage
