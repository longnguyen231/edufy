import type { AdminStudentStatus } from "@/src/type/admin/student"

export const STUDENT_STATUS_LABELS: Record<AdminStudentStatus, string> = {
  VERIFIED: "Đã xác minh",
  PENDING: "Chờ duyệt",
}

export const STUDENT_STATUS_BADGE_COLORS: Record<AdminStudentStatus, "success" | "warning"> = {
  VERIFIED: "success",
  PENDING: "warning",
}

export const STUDENT_STATUS_OPTIONS = (Object.keys(STUDENT_STATUS_LABELS) as AdminStudentStatus[]).map((status) => ({
  value: status,
  label: STUDENT_STATUS_LABELS[status],
}))

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
})

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
})

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat("vi-VN")

export const formatDateTime = (value?: string | null, withTime = true) => {
  if (!value) {
    return "—"
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return "—"
  }
  return withTime ? dateTimeFormatter.format(parsed) : dateFormatter.format(parsed)
}

export const formatCurrency = (value?: number | null) => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—"
  }
  return currencyFormatter.format(value)
}

export const formatNumber = (value?: number | null) => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—"
  }
  return numberFormatter.format(value)
}

export const buildStudentDisplayName = (params: {
  firstName: string | null
  lastName: string | null
  username?: string | null
  email?: string | null
  id?: string
}) => {
  const parts = [params.lastName, params.firstName].filter(Boolean)
  if (parts.length > 0) {
    return parts.join(" ")
  }
  if (params.username) {
    return params.username
  }
  if (params.email) {
    return params.email
  }
  if (params.id) {
    return `Học viên #${params.id.slice(0, 8)}`
  }
  return "Học viên"
}
