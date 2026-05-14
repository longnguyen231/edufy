import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type {
  RefundApprovalStatus,
  RefundDetailData,
  RefundListFilters,
  RefundListResult,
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

type ApiStatusResponse<T = null> =
  | BaseResponse<T>
  | {
      status: string
      message?: string
      data?: T
      metadata?: BaseResponse<T>["metadata"]
    }

const ensureApiSuccess = (payload: ApiStatusResponse | null | undefined, fallbackMessage: string) => {
  const normalizedStatus = typeof payload?.status === "string" ? payload.status.toLowerCase() : ""
  if (normalizedStatus !== "success") {
    throw new Error(payload?.message || fallbackMessage)
  }
}

const buildListQueryParams = (options: RefundQueryOptions = {}) => {
  const page = options.page ?? 0
  const size = options.size ?? 10
  const filters: RefundListFilters = options.filters ?? {}

  return {
    page,
    size,
    params: {
      page,
      size,
      "filter.bankname": normalizeQueryText(filters.bankName),
      "filter.accountName": normalizeQueryText(filters.accountName),
      "filter.accountNumber": normalizeQueryText(filters.accountNumber),
      "filter.status": filters.status ?? null,
      "filter.minAmount": normalizeAmount(filters.minAmount),
      "filter.maxAmount": normalizeAmount(filters.maxAmount),
    },
  }
}

const mapRefundListResponse = ({
  payload,
  page,
  size,
}: {
  payload: BaseResponse<RefundSummary[] | null>
  page: number
  size: number
}): RefundListResult => {
  const items = Array.isArray(payload.data)
    ? payload.data.map((item) => ({
        ...item,
        status: normalizeStatus((item as { status?: string | null })?.status),
      }))
    : []
  const metadata = payload.metadata ?? {}

  return {
    data: items,
    metadata: {
      page: metadata.page ?? page,
      size: metadata.size ?? size,
      total: metadata.total ?? items.length,
    },
  }
}

const getRefunds = async (options: RefundQueryOptions = {}): Promise<RefundListResult> => {
  const query = buildListQueryParams(options)
  const response = await authenticatedApi.get<BaseResponse<RefundSummary[] | null>>("/v1/refunds", {
    params: query.params,
  })

  return mapRefundListResponse({ payload: response.data, page: query.page, size: query.size })
}

const getTrashRefunds = async (options: RefundQueryOptions = {}): Promise<RefundListResult> => {
  const query = buildListQueryParams(options)
  const response = await authenticatedApi.get<BaseResponse<RefundSummary[] | null>>("/v1/refunds/trash", {
    params: query.params,
  })

  return mapRefundListResponse({ payload: response.data, page: query.page, size: query.size })
}

const updateRefundStatus = async (
  refundId: string,
  status: RefundApprovalStatus,
  payload?: {
    transferProofUrl?: string | null
    reason?: string | null
    images?: string[] | null
  },
): Promise<void> => {
  const normalizedId = refundId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã yêu cầu hoàn tiền để cập nhật.")
  }

  const requestBody: {
    status: RefundApprovalStatus
    reason?: string
    images?: string[]
  } = { status }

  const normalizedReason = payload?.reason?.trim()
  if (normalizedReason) {
    requestBody.reason = normalizedReason
  }

  const imageSources = payload?.images ?? (payload?.transferProofUrl ? [payload.transferProofUrl] : null)
  if (Array.isArray(imageSources)) {
    const normalizedImages = imageSources
      .map((image) => image?.trim())
      .filter((image): image is string => Boolean(image && image.length > 0))
    if (normalizedImages.length > 0) {
      requestBody.images = normalizedImages
    }
  }

  const response = await authenticatedApi.put<ApiStatusResponse<null>>(`/v1/refunds/${normalizedId}`, requestBody)

  ensureApiSuccess(response.data, "Không thể thay đổi trạng thái yêu cầu hoàn tiền.")
}

const deleteRefund = async (refundId: string): Promise<void> => {
  const normalizedId = refundId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy yêu cầu hoàn tiền để xóa.")
  }

  const response = await authenticatedApi.delete<ApiStatusResponse<null>>(`/v1/refunds/${normalizedId}`)
  ensureApiSuccess(response.data, "Không thể chuyển yêu cầu vào thùng rác.")
}

const restoreRefund = async (refundId: string): Promise<void> => {
  const normalizedId = refundId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy yêu cầu hoàn tiền để khôi phục.")
  }

  const response = await authenticatedApi.put<ApiStatusResponse<null>>(`/v1/refunds/${normalizedId}/restore`)
  ensureApiSuccess(response.data, "Không thể khôi phục yêu cầu hoàn tiền.")
}

const hardDeleteRefund = async (refundId: string): Promise<void> => {
  const normalizedId = refundId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy yêu cầu hoàn tiền để xóa vĩnh viễn.")
  }

  const response = await authenticatedApi.delete<ApiStatusResponse<null>>(`/v1/refunds/${normalizedId}/hard`)
  ensureApiSuccess(response.data, "Không thể xóa vĩnh viễn yêu cầu hoàn tiền.")
}

const refundAdminService = {
  getRefunds,
  getTrashRefunds,
  updateRefundStatus,
  deleteRefund,
  restoreRefund,
  hardDeleteRefund,
  async getRefundDetail(refundId: string): Promise<RefundDetailData> {
    const normalizedId = refundId?.trim()
    if (!normalizedId) {
      throw new Error("Không tìm thấy mã yêu cầu hoàn tiền.")
    }

    const response = await authenticatedApi.get<BaseResponse<RefundDetailData | null>>(
      `/v1/refunds/${normalizedId}`,
    )

    const payload = response.data.data

    if (!payload || !payload.refund) {
      throw new Error("Không tìm thấy dữ liệu chi tiết hoàn tiền.")
    }

    const normalizedRefund = {
      ...payload.refund,
      status: normalizeStatus((payload.refund as { status?: string | null })?.status),
    }

    return {
      ...payload,
      refund: normalizedRefund,
    }
  },
}

export default refundAdminService
