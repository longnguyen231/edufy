"use client"

import type { StudentMetrics } from "@/src/type/admin/student"
import { formatCurrency, formatDateTime, formatNumber } from "./student-helpers"

const formatPercentage = (value?: number | null) => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—"
  }
  return `${(value * 100).toFixed(1)}%`
}

const metricsConfig: {
  key: keyof StudentMetrics
  label: string
  formatter: (value: StudentMetrics[keyof StudentMetrics]) => string
}[] = [
  { key: "totalSpent", label: "Tổng chi tiêu", formatter: (value) => formatCurrency(value as number | null) },
  { key: "totalCompletedSessions", label: "Buổi hoàn tất", formatter: (value) => formatNumber(value as number | null) },
  { key: "totalCancelledSessions", label: "Buổi hủy", formatter: (value) => formatNumber(value as number | null) },
  { key: "cancellationRate", label: "Tỉ lệ hủy", formatter: (value) => formatPercentage(value as number | null) },
  { key: "averageSessionPrice", label: "Giá TB/buổi", formatter: (value) => formatCurrency(value as number | null) },
  { key: "activeTutorsCount", label: "Gia sư đang hoạt động", formatter: (value) => formatNumber(value as number | null) },
  { key: "favouriteTutorsCount", label: "Gia sư yêu thích", formatter: (value) => formatNumber(value as number | null) },
  {
    key: "subscriptionStatus",
    label: "Trạng thái gói",
    formatter: (value) => (typeof value === "string" && value.length > 0 ? value : "—"),
  },
  {
    key: "lastOrderDate",
    label: "Đơn gần nhất",
    formatter: (value) => (typeof value === "string" ? formatDateTime(value, false) : "—"),
  },
]

const StudentMetricsCards = ({ metrics }: { metrics?: StudentMetrics | null }) => {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {metricsConfig.map((config) => (
        <div
          key={config.key}
          className="rounded-3xl border border-slate-100 bg-white/95 p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.02]"
        >
          <p className="text-sm text-slate-500">{config.label}</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
            {metrics ? config.formatter(metrics[config.key]) : "—"}
          </p>
        </div>
      ))}
    </div>
  )
}

export default StudentMetricsCards
