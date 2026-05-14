import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type {
  PayrollStatus,
  TutorPayrollAttachment,
  TutorPayrollListFilters,
  TutorPayrollListResult,
  TutorPayrollPaymentInfo,
  TutorPayrollQueryOptions,
  TutorPayrollSessionListFilters,
  TutorPayrollSessionListResult,
  TutorPayrollSessionQueryOptions,
  TutorPayrollSummary,
} from "@/src/type/payroll"

const normalizeAmount = (value?: number | null) => {
  if (typeof value !== "number") {
    return null
  }
  return Number.isFinite(value) ? value : null
}

const normalizeText = (value?: string | null) => {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : null
}

const normalizeStatus = (value?: string | null): PayrollStatus => {
  const normalized = typeof value === "string" ? value.trim().toUpperCase() : undefined
  switch (normalized) {
    case "APPROVED":
      return "APPROVED"
    case "REJECTED":
      return "REJECTED"
    case "COMPLETED":
      return "COMPLETED"
    default:
      return "PENDING"
  }
}

const toPayrollSummary = (payload: Partial<TutorPayrollSummary> & { totalAmount?: number | null }) => {
  return {
    id: payload.id ?? "",
    tutorId: payload.tutorId ?? null,
    tutorName: payload.tutorName ?? payload.accountName ?? null,
    bankName: payload.bankName ?? "",
    accountName: payload.accountName ?? "",
    accountNumber: payload.accountNumber ?? "",
    bankBin: payload.bankBin ?? null,
    shortName: payload.shortName ?? null,
    logo: payload.logo ?? null,
    amount: typeof payload.amount === "number" && Number.isFinite(payload.amount)
      ? payload.amount
      : typeof payload.totalAmount === "number" && Number.isFinite(payload.totalAmount)
        ? payload.totalAmount
        : 0,
    month: typeof payload.month === "number" && Number.isFinite(payload.month) ? payload.month : 0,
    year: typeof payload.year === "number" && Number.isFinite(payload.year) ? payload.year : 0,
    status: normalizeStatus((payload as { status?: string | null }).status),
    tutorReason: payload.tutorReason ?? null,
    adminReason: payload.adminReason ?? null,
    tutorUrls: Array.isArray(payload.tutorUrls) ? payload.tutorUrls : null,
    urls: Array.isArray(payload.urls) ? payload.urls : null,
    createdAt: payload.createdAt ?? null,
    updatedAt: payload.updatedAt ?? null,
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

const buildListQueryParams = (options: TutorPayrollQueryOptions = {}) => {
  const page = options.page ?? 0
  const size = options.size ?? 10
  const filters: TutorPayrollListFilters = options.filters ?? {}

  return {
    page,
    size,
    params: {
      page,
      size,
      "filter.bankname": normalizeText(filters.bankName),
      "filter.accountName": normalizeText(filters.accountName),
      "filter.accountNumber": normalizeText(filters.accountNumber),
      "filter.status": filters.status ?? null,
      "filter.minAmount": normalizeAmount(filters.minAmount ?? null),
      "filter.maxAmount": normalizeAmount(filters.maxAmount ?? null),
      "filter.month": typeof filters.month === "number" ? filters.month : null,
      "filter.year": typeof filters.year === "number" ? filters.year : null,
      month: typeof filters.month === "number" ? filters.month : null,
      year: typeof filters.year === "number" ? filters.year : null,
    },
  }
}

const mapPayrollListResponse = ({
  payload,
  page,
  size,
}: {
  payload: BaseResponse<TutorPayrollSummary[] | null>
  page: number
  size: number
}): TutorPayrollListResult => {
  const items = Array.isArray(payload.data)
    ? payload.data.map((item) => toPayrollSummary(item))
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

const getPayrolls = async (options: TutorPayrollQueryOptions = {}): Promise<TutorPayrollListResult> => {
  const query = buildListQueryParams(options)
  const response = await authenticatedApi.get<BaseResponse<TutorPayrollSummary[] | null>>("/v1/payrolls", {
    params: query.params,
  })

  return mapPayrollListResponse({ payload: response.data, page: query.page, size: query.size })
}

const getTrashPayrolls = async (options: TutorPayrollQueryOptions = {}): Promise<TutorPayrollListResult> => {
  const query = buildListQueryParams(options)
  const response = await authenticatedApi.get<BaseResponse<TutorPayrollSummary[] | null>>("/v1/payrolls/trash", {
    params: query.params,
  })

  return mapPayrollListResponse({ payload: response.data, page: query.page, size: query.size })
}

const getPayrollSessions = async (
  payrollId: string,
  options: TutorPayrollSessionQueryOptions = {},
): Promise<TutorPayrollSessionListResult> => {
  const normalizedId = payrollId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã bảng lương.")
  }

  const page = options.page ?? 0
  const size = options.size ?? 10
  const filters: TutorPayrollSessionListFilters = options.filters ?? {}

  const response = await authenticatedApi.get<BaseResponse<unknown>>(
    `/v1/payrolls/${normalizedId}/sessions`,
    {
      params: {
        page,
        size,
        "filter.name": normalizeText(filters.name),
        "filter.subjectId": normalizeText(filters.subjectId),
        "filter.startDate": normalizeText(filters.startDate),
        "filter.endDate": normalizeText(filters.endDate),
        "filter.startHour": normalizeText(filters.startHour),
        "filter.endHour": normalizeText(filters.endHour),
        "filter.minPrice": normalizeAmount(filters.minPrice ?? null),
        "filter.maxPrice": normalizeAmount(filters.maxPrice ?? null),
      },
    },
  )

  const data = (response.data as BaseResponse<Array<Record<string, unknown>> | null>).data ?? []
  const metadata = (response.data as BaseResponse<unknown>).metadata ?? {}

  const sessions = Array.isArray(data)
    ? data.map((item) => {
        const rawDate = typeof item.date === "string" ? item.date : typeof item.startDate === "string" ? item.startDate : null
        const tutorPayload = (item as { tutor?: { id?: string; username?: string; avatar?: string | null } }).tutor

        return {
          id: String(item.id ?? ""),
          name: String(item.name ?? "Chưa cập nhật"),
          date: rawDate,
          subjectId: typeof item.subjectId === "string" ? item.subjectId : null,
          subjectName: typeof item.subjectName === "string" ? item.subjectName : null,
          startDate: rawDate ?? "",
          endDate: typeof item.endDate === "string" ? item.endDate : null,
          startHour: typeof item.startHour === "string" ? item.startHour : "",
          endHour: typeof item.endHour === "string" ? item.endHour : "",
          price: typeof item.price === "number" && Number.isFinite(item.price) ? item.price : 0,
          status: typeof item.status === "string" ? item.status : null,
          tutor: tutorPayload
            ? {
                id: String(tutorPayload.id ?? ""),
                username: String(tutorPayload.username ?? ""),
                avatar: typeof tutorPayload.avatar === "string" ? tutorPayload.avatar : null,
              }
            : null,
        }
      })
    : []

  return {
    data: sessions,
    metadata: {
      page: metadata.page ?? page,
      size: metadata.size ?? size,
      total: metadata.total ?? sessions.length,
    },
  }
}

const getPayrollPaymentInfo = async (payrollId: string): Promise<TutorPayrollPaymentInfo> => {
  const normalizedId = payrollId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã bảng lương.")
  }

  const response = await authenticatedApi.get<BaseResponse<TutorPayrollPaymentInfo | null>>(
    `/v1/payrolls/${normalizedId}/payment`,
  )

  const payload = response.data.data
  if (!payload) {
    throw new Error("Không tìm thấy thông tin thanh toán.")
  }

  return payload
}

const getPayrollAttachments = async (payrollId: string): Promise<TutorPayrollAttachment[]> => {
  const normalizedId = payrollId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã bảng lương.")
  }

  const response = await authenticatedApi.get<BaseResponse<Array<{ urls?: string | null }> | null>>(
    `/v1/payrolls/${normalizedId}/attachment`,
  )

  const payload = response.data.data ?? []
  return payload
    .map((item) => item.urls?.trim())
    .filter((url): url is string => Boolean(url && url.length > 0))
}

const updatePayrollStatus = async (
  payrollId: string,
  status: PayrollStatus,
  payload?: {
    adminReason?: string | null
    urls?: string[] | null
  },
): Promise<void> => {
  const normalizedId = payrollId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã bảng lương để cập nhật.")
  }

  const requestBody: {
    status: PayrollStatus
    adminReason?: string
    urls?: string[]
  } = { status }

  const normalizedReason = payload?.adminReason?.trim()
  if (normalizedReason) {
    requestBody.adminReason = normalizedReason
  }

  const normalizedUrls = (payload?.urls ?? [])
    .map((url) => url?.trim())
    .filter((url): url is string => Boolean(url))
  if (normalizedUrls.length > 0) {
    requestBody.urls = normalizedUrls
  }

  await authenticatedApi.patch(`/v1/payrolls/${normalizedId}`, requestBody)
}

const deletePayroll = async (payrollId: string): Promise<void> => {
  const normalizedId = payrollId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy bảng lương để xóa.")
  }

  const response = await authenticatedApi.delete<ApiStatusResponse<null>>(`/v1/payrolls/${normalizedId}`)
  ensureApiSuccess(response.data, "Không thể chuyển bảng lương vào thùng rác.")
}

const restorePayroll = async (payrollId: string): Promise<void> => {
  const normalizedId = payrollId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy bảng lương để khôi phục.")
  }

  const response = await authenticatedApi.put<ApiStatusResponse<null>>(`/v1/payrolls/${normalizedId}/restore`)
  ensureApiSuccess(response.data, "Không thể khôi phục bảng lương.")
}

const hardDeletePayroll = async (payrollId: string): Promise<void> => {
  const normalizedId = payrollId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy bảng lương để xóa vĩnh viễn.")
  }

  const response = await authenticatedApi.delete<ApiStatusResponse<null>>(`/v1/payrolls/${normalizedId}/hard`)
  ensureApiSuccess(response.data, "Không thể xóa vĩnh viễn bảng lương.")
}

export const tutorPayrollAdminService = {
  getPayrolls,
  getTrashPayrolls,
  getPayrollSessions,
  getPayrollAttachments,
  getPayrollPaymentInfo,
  updatePayrollStatus,
  deletePayroll,
  restorePayroll,
  hardDeletePayroll,
}

export default tutorPayrollAdminService
