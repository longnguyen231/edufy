export const SESSION_STATUS_LABELS: Record<string, string> = {
  HOLDING: "Đang giữ chỗ",
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  CANCELLED_BY_STUDENT: "Học viên đã huỷ",
  CANCELLED_BY_TUTOR: "Gia sư đã huỷ",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã huỷ",
  BOOKED: "Đã đặt",
  READY: "Sẵn sàng",
  IN_PROGRESS: "Đang diễn ra",
  REFUNDED: "Đã hoàn",
}

export const SESSION_STATUS_BADGE_COLORS: Record<string, string> = {
  HOLDING: "bg-violet-100 text-violet-700 border border-violet-200",
  PENDING: "bg-amber-100 text-amber-700 border border-amber-200",
  CONFIRMED: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  CANCELLED_BY_STUDENT: "bg-rose-100 text-rose-700 border border-rose-200",
  CANCELLED_BY_TUTOR: "bg-rose-100 text-rose-700 border border-rose-200",
  COMPLETED: "bg-sky-100 text-sky-700 border border-sky-200",
  CANCELLED: "bg-rose-100 text-rose-700 border border-rose-200",
  BOOKED: "bg-primary/10 text-primary border border-primary/30",
  READY: "bg-blue-100 text-blue-700 border border-blue-200",
  IN_PROGRESS: "bg-amber-200 text-amber-700 border border-amber-300",
  REFUNDED: "bg-rose-50 text-rose-600 border border-rose-200",
}

export const SESSION_STATUS_ORDER: string[] = [
  "HOLDING",
  "PENDING",
  "CONFIRMED",
  "CANCELLED_BY_TUTOR",
  "CANCELLED_BY_STUDENT",
  "COMPLETED",
  "CANCELLED",
]

const SESSION_STATUS_FALLBACK = {
  label: "Chưa đặt",
  badgeClass: "bg-slate-100 text-slate-600 border border-slate-200",
}

export const getSessionStatusLabel = (status?: string | null) => {
  if (!status) {
    return SESSION_STATUS_FALLBACK.label
  }
  return SESSION_STATUS_LABELS[status] ?? status
}

export const getSessionStatusBadgeClass = (status?: string | null) => {
  if (!status) {
    return SESSION_STATUS_FALLBACK.badgeClass
  }
  return SESSION_STATUS_BADGE_COLORS[status] ?? SESSION_STATUS_FALLBACK.badgeClass
}
