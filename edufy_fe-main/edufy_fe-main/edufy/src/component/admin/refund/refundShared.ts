import type { BankInfo } from "@/src/type/bank"
import type { RefundListFilters, RefundSummary } from "@/src/type/refund"

export type RefundFilterFormValues = {
  bankName: string
  accountName: string
  accountNumber: string
  status: "ALL" | RefundListFilters["status"]
  minAmount: string
  maxAmount: string
}

export const defaultRefundFilterValues: RefundFilterFormValues = {
  bankName: "",
  accountName: "",
  accountNumber: "",
  status: "ALL",
  minAmount: "",
  maxAmount: "",
}

export const formatRefundCurrencyValue = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value)

const normalizeAmount = (amount: string) => {
  const numeric = Number(amount)
  if (Number.isNaN(numeric) || amount.trim().length === 0) {
    return null
  }
  return numeric
}

export const buildRefundFiltersPayload = (values: RefundFilterFormValues): RefundListFilters => ({
  bankName: values.bankName.trim() || null,
  accountName: values.accountName.trim() || null,
  accountNumber: values.accountNumber.trim() || null,
  status: values.status === "ALL" ? null : values.status,
  minAmount: normalizeAmount(values.minAmount),
  maxAmount: normalizeAmount(values.maxAmount),
})

export const normalizeBankLookupKey = (value?: string | null) => {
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

export const buildBankDirectoryIndex = (banks: BankInfo[]) => {
  const index = new Map<string, BankInfo>()
  banks.forEach((bank) => {
    const acqKey = normalizeBankLookupKey(bank.acqId)
    if (acqKey) {
      index.set(`acq:${acqKey}`, bank)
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

export type BankDirectoryIndex = ReturnType<typeof buildBankDirectoryIndex>

export const resolveBankFromDirectory = (refund: RefundSummary, index: BankDirectoryIndex): BankInfo | null => {
  if (index.size === 0) {
    return null
  }

  const acqKey = normalizeBankLookupKey(refund.acqId)
  if (acqKey) {
    const match = index.get(`acq:${acqKey}`)
    if (match) {
      return match
    }
  }

  const shortKey = normalizeBankLookupKey(refund.shortName)
  if (shortKey) {
    const match = index.get(`short:${shortKey}`)
    if (match) {
      return match
    }
  }

  const nameKey = normalizeBankLookupKey(refund.bankName)
  if (nameKey) {
    const match = index.get(`name:${nameKey}`)
    if (match) {
      return match
    }
  }

  return null
}

export const mergeRefundsWithBankDirectory = (refunds: RefundSummary[], index: BankDirectoryIndex) => {
  if (index.size === 0) {
    return refunds
  }

  return refunds.map((refund) => {
    if (refund.acqId && refund.logo && refund.shortName) {
      return refund
    }

    const fallbackBank = resolveBankFromDirectory(refund, index)
    if (!fallbackBank) {
      return refund
    }

    return {
      ...refund,
      acqId: refund.acqId ?? fallbackBank.acqId,
      shortName: refund.shortName ?? fallbackBank.shortName ?? null,
      logo: refund.logo ?? fallbackBank.logo ?? null,
    }
  })
}
