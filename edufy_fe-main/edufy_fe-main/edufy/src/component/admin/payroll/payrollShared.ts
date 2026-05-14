import type { BankInfo } from "@/src/type/bank"
import type { TutorPayrollListFilters, TutorPayrollSummary } from "@/src/type/payroll"

export type TutorPayrollFilterFormValues = {
  bankName: string
  accountName: string
  accountNumber: string
  status: "ALL" | TutorPayrollListFilters["status"]
  minAmount: string
  maxAmount: string
  month: string
  year: string
}

export const defaultTutorPayrollFilterValues: TutorPayrollFilterFormValues = {
  bankName: "",
  accountName: "",
  accountNumber: "",
  status: "ALL",
  minAmount: "",
  maxAmount: "",
  month: "",
  year: "",
}

const parseNumber = (value: string) => {
  if (!value || value.trim().length === 0) {
    return null
  }
  const parsed = Number(value)
  return Number.isNaN(parsed) ? null : parsed
}

export const buildTutorPayrollFiltersPayload = (values: TutorPayrollFilterFormValues): TutorPayrollListFilters => ({
  bankName: values.bankName.trim() || null,
  accountName: values.accountName.trim() || null,
  accountNumber: values.accountNumber.trim() || null,
  status: values.status === "ALL" ? null : values.status,
  minAmount: parseNumber(values.minAmount),
  maxAmount: parseNumber(values.maxAmount),
  month: parseNumber(values.month),
  year: parseNumber(values.year),
})

export const formatTutorPayrollCurrencyValue = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value)

const normalizeBankLookupKey = (value?: string | null) => {
  if (!value) {
    return null
  }
  return value
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]/g, "")
}

export const buildPayrollBankDirectoryIndex = (banks: BankInfo[]) => {
  const index = new Map<string, BankInfo>()
  banks.forEach((bank) => {
    const binKey = normalizeBankLookupKey(bank.acqId)
    if (binKey) {
      index.set(`bin:${binKey}`, bank)
    }
    const shortKey = normalizeBankLookupKey(bank.shortName)
    if (shortKey) {
      index.set(`short:${shortKey}`, bank)
    }
    const nameKey = normalizeBankLookupKey(bank.name)
    if (nameKey) {
      index.set(`name:${nameKey}`, bank)
    }
  })
  return index
}

export type PayrollBankDirectoryIndex = ReturnType<typeof buildPayrollBankDirectoryIndex>

export const resolvePayrollBankFromDirectory = (
  payroll: TutorPayrollSummary,
  index: PayrollBankDirectoryIndex,
): BankInfo | null => {
  if (index.size === 0) {
    return null
  }
  const binKey = normalizeBankLookupKey(payroll.bankBin)
  if (binKey) {
    const match = index.get(`bin:${binKey}`)
    if (match) {
      return match
    }
  }
  const shortKey = normalizeBankLookupKey(payroll.shortName)
  if (shortKey) {
    const match = index.get(`short:${shortKey}`)
    if (match) {
      return match
    }
  }
  const nameKey = normalizeBankLookupKey(payroll.bankName)
  if (nameKey) {
    const match = index.get(`name:${nameKey}`)
    if (match) {
      return match
    }
  }
  return null
}

export const mergePayrollsWithBankDirectory = (
  payrolls: TutorPayrollSummary[],
  index: PayrollBankDirectoryIndex,
) => {
  if (index.size === 0) {
    return payrolls
  }
  return payrolls.map((payroll) => {
    if (payroll.logo && payroll.shortName && payroll.bankBin) {
      return payroll
    }
    const fallback = resolvePayrollBankFromDirectory(payroll, index)
    if (!fallback) {
      return payroll
    }
    return {
      ...payroll,
      bankBin: payroll.bankBin ?? fallback.acqId ?? null,
      shortName: payroll.shortName ?? fallback.shortName ?? null,
      logo: payroll.logo ?? fallback.logo ?? null,
    }
  })
}
