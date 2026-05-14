import { format } from "date-fns"
import { vi } from "date-fns/locale"

export const formatSessionDate = (value: string) => {
  if (!value) {
    return "Chưa cập nhật"
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return value
  }
  try {
    return format(parsed, "EEEE, dd/MM/yyyy", { locale: vi })
  } catch (error) {
    return value
  }
}

export const formatSessionHour = (value: string) => {
  if (!value) {
    return "--:--"
  }
  return value.slice(0, 5)
}

export const formatSessionPrice = (value: number) => {
  if (Number.isNaN(value)) {
    return "0 ₫"
  }
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value)
}
