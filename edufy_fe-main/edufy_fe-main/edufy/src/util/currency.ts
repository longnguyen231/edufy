export const formatVndInput = (value: string): string => {
  const digitsOnly = value.replace(/\D/g, "")
  if (!digitsOnly) {
    return ""
  }
  const numeric = Number(digitsOnly)
  if (Number.isNaN(numeric)) {
    return ""
  }
  return new Intl.NumberFormat("vi-VN").format(numeric)
}

export const parseVndInputToNumber = (value: string): number | null => {
  if (typeof value !== "string") {
    return null
  }
  const digitsOnly = value.replace(/\D/g, "")
  if (!digitsOnly) {
    return null
  }
  const numeric = Number(digitsOnly)
  return Number.isNaN(numeric) ? null : numeric
}
