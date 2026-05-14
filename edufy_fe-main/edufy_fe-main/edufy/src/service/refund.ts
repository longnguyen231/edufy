import { authenticatedApi } from "./api"
import type { BaseResponse } from "@/src/type/response"
import type {
  RefundListFilters,
  RefundListResult,
  RefundDetailData,
  RefundQueryOptions,
  RefundStatus,
  RefundSummary,
} from "@/src/type/refund"

const normalizeAmount = (value?: number | null) => {
  if (typeof value !== "number") {
    return null
  }
  return Number.isFinite(value) ? value : null
}

const normalizeQueryText = (value?: string | null) => {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : null
}

const normalizeStatus = (value?: string | null): RefundStatus => {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : undefined
  switch (normalized) {
    case "PENDING_PAYMENT":
      return "PENDING_PAYMENT"
    case "COMPLETED":
      return "COMPLETED"
    case "REJECTED":
      return "REJECTED"
    case "APPROVED":
      return "PENDING_PAYMENT"
    default:
      return "PENDING"
  }
}

const getStudentRefunds = async (options: RefundQueryOptions = {}): Promise<RefundListResult> => {
  const page = options.page ?? 0
  const size = options.size ?? 10
  const filters: RefundListFilters = options.filters ?? {}

  const response = await authenticatedApi.get<BaseResponse<RefundSummary[] | null>>(
    "/v1/refunds/student",
    {
      params: {
        page,
        size,
        "filter.bankName": normalizeQueryText(filters.bankName),
        "filter.accountName": normalizeQueryText(filters.accountName),
        "filter.accountNumber": normalizeQueryText(filters.accountNumber),
        "filter.status": filters.status ?? null,
        "filter.minAmount": normalizeAmount(filters.minAmount),
        "filter.maxAmount": normalizeAmount(filters.maxAmount),
      },
    },
  )

  const items = Array.isArray(response.data.data)
    ? response.data.data.map((item) => ({
        ...item,
        status: normalizeStatus((item as { status?: string | null })?.status),
        sessionId: typeof item.sessionId === "string" && item.sessionId.trim().length > 0 ? item.sessionId.trim() : null,
      }))
    : []
  const metadata = response.data.metadata ?? {}

  return {
    data: items,
    metadata: {
      page: typeof metadata.page === "number" ? metadata.page : page,
      size: typeof metadata.size === "number" ? metadata.size : size,
      total: typeof metadata.total === "number" ? metadata.total : items.length,
    },
  }
}

const getStudentRefundDetail = async (refundId: string): Promise<RefundDetailData> => {
  const trimmedId = refundId?.trim()
  if (!trimmedId) {
    throw new Error("Thiếu mã yêu cầu hoàn tiền.")
  }

  const response = await authenticatedApi.get<BaseResponse<RefundDetailData | null>>(
    `/v1/refunds/${trimmedId}`,
  )

  const payload = response.data.data

  if (!payload || !payload.refund) {
    throw new Error("Không tìm thấy chi tiết hoàn tiền.")
  }

  const normalizedRefund = {
    ...payload.refund,
    status: normalizeStatus((payload.refund as { status?: string | null })?.status),
  }

  return {
    refund: normalizedRefund,
    student: payload.student,
    session: payload.session ?? null,
    orderItem: payload.orderItem ?? null,
  }
}

const studentRefundService = {
  getStudentRefunds,
  getStudentRefundDetail,
}

export default studentRefundService
