import type { AdminTutorStatus, AdminTutorSubscriptionStatus } from "@/src/type/admin/tutor"

export const TUTOR_STATUS_LABELS: Record<AdminTutorStatus, string> = {
  PENDING: "Chờ duyệt",
  ACTIVE: "Đang hoạt động",
  SUSPENDED: "Tạm dừng",
  BANNED: "Bị cấm",
}

export const TUTOR_STATUS_BADGE_COLORS: Record<AdminTutorStatus, "primary" | "success" | "warning" | "error"> = {
  PENDING: "warning",
  ACTIVE: "success",
  SUSPENDED: "primary",
  BANNED: "error",
}

export const TUTOR_STATUS_OPTIONS = (Object.keys(TUTOR_STATUS_LABELS) as AdminTutorStatus[]).map((status) => ({
  value: status,
  label: TUTOR_STATUS_LABELS[status],
}))

export const SUBSCRIPTION_STATUS_LABELS: Record<AdminTutorSubscriptionStatus, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  ACTIVE: "Hiệu lực",
  EXPIRED: "Hết hạn",
  REFUND_REQUESTED: "Yêu cầu hoàn",
  REFUNDED: "Đã hoàn",
  REFUNDED_REJECTED: "Từ chối hoàn",
  CANCELLED: "Đã hủy",
  FAILED: "Thất bại",
}

export const SUBSCRIPTION_STATUS_OPTIONS = (
  Object.keys(SUBSCRIPTION_STATUS_LABELS) as AdminTutorSubscriptionStatus[]
).map((status) => ({
  value: status,
  label: SUBSCRIPTION_STATUS_LABELS[status],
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

export const formatDateTime = (value?: string | null, withTime = true) => {
  if (!value) {
    return "—"
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }
  return withTime ? dateTimeFormatter.format(date) : dateFormatter.format(date)
}

export const formatCurrency = (value?: number | null) => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—"
  }
  return currencyFormatter.format(value)
}

export const buildTutorDisplayName = (params: {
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
    return `Gia sư #${params.id.slice(0, 8)}`
  }
  return "Gia sư chưa có tên"
}
