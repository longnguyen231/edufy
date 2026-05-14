"use client"

import type { TutorMetrics } from "@/src/type/admin/tutor"
import { formatCurrency } from "./tutor-helpers"

const numberFormatter = new Intl.NumberFormat("vi-VN")

const formatInteger = (value?: number | null) => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—"
  }
  return numberFormatter.format(value)
}

type MetricConfig = {
  key: keyof TutorMetrics
  label: string
  formatter?: (value?: number | null) => string
}

const metricsConfig: MetricConfig[] = [
  { key: "totalSessions", label: "Tổng buổi học", formatter: formatInteger },
  { key: "completedSessions", label: "Hoàn tất", formatter: formatInteger },
  { key: "upcomingSessions", label: "Sắp diễn ra", formatter: formatInteger },
  { key: "cancelledSessions", label: "Đã hủy", formatter: formatInteger },
  { key: "totalStudents", label: "Học viên đã dạy", formatter: formatInteger },
  { key: "favouriteCount", label: "Lượt yêu thích", formatter: formatInteger },
  { key: "totalRevenue", label: "Doanh thu", formatter: formatCurrency },
  { key: "refundedAmount", label: "Hoàn tiền", formatter: formatCurrency },
  { key: "averageSessionPrice", label: "Giá TB/buổi", formatter: formatCurrency },
]

const TutorMetricsCards = ({ metrics }: { metrics?: TutorMetrics | null }) => {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {metricsConfig.map((metric) => (
        <div
          key={metric.key}
          className="rounded-3xl border border-slate-100 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.02]"
        >
          <p className="text-sm text-slate-500">{metric.label}</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
            {metric.formatter ? metric.formatter(metrics?.[metric.key]) : formatInteger(metrics?.[metric.key])}
          </p>
        </div>
      ))}
    </div>
  )
}

export default TutorMetricsCards
