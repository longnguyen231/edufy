import { authenticatedApi } from "./api"
import type { BaseResponse } from "../type/response"
import type {
  SessionListResult,
  SessionStatus,
  SessionSummary,
  StudentSessionDetail,
  TutorSessionDetail,
} from "../type/session"

const buildSessionsPath = (role: "student" | "tutor") => {
  return role === "tutor" ? `/v1/sessions/tutor` : `/v1/sessions/student`
}

export type SessionFilters = {
  name?: string | null
  status?: SessionStatus | null
  subjectId?: string | null
  startDate?: string | null
  endDate?: string | null
  startHour?: string | null
  endHour?: string | null
  minPrice?: number | null
  maxPrice?: number | null
}

export type SessionQueryOptions = {
  page?: number
  size?: number
  filters?: SessionFilters
}

export type TutorWeeklySessionFilters = Omit<SessionFilters, "status">

export type TutorWeeklySessionQueryOptions = {
  page?: number
  size?: number
  filters?: TutorWeeklySessionFilters
}

export type BookSessionPayload = {
  sessionIds: string[]
}

export type QrCodeData = {
  qrCode: string
  qrDataURL: string | null
}

export type QrCodeResponse = {
  code: string
  desc: string | null
  data: QrCodeData | null
  expiresIn: number
}

const normalizeHour = (value?: string | null) => {
  if (!value) {
    return null
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed
  }
  if (/^\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00`
  }
  return trimmed
}

const getSessions = async (
  role: "student" | "tutor",
  options: SessionQueryOptions = {},
): Promise<SessionListResult> => {
  const path = buildSessionsPath(role)
  const page = options.page ?? 0
  const size = options.size ?? 10
  const filters = options.filters ?? {}
  const response = await authenticatedApi.get<BaseResponse<SessionSummary[]>>(path, {
    params: {
      page,
      size,
      "filter.name": filters.name ?? null,
      "filter.status": filters.status ?? null,
      "filter.subjectId": filters.subjectId ?? null,
      "filter.startDate": filters.startDate ?? null,
      "filter.endDate": filters.endDate ?? null,
      "filter.startHour": normalizeHour(filters.startHour),
      "filter.endHour": normalizeHour(filters.endHour),
      "filter.minPrice": filters.minPrice ?? null,
      "filter.maxPrice": filters.maxPrice ?? null,
    },
  })

  const sessions = response.data.data ?? []
  const metadata = response.data.metadata ?? {}
  return {
    data: sessions,
    metadata: {
      page: metadata.page ?? page,
      size: metadata.size ?? size,
      total: metadata.total ?? sessions.length,
    },
  }
}

const getStudentSessionDetail = async (sessionId: string): Promise<StudentSessionDetail> => {
  const normalizedId = sessionId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã buổi học để tải chi tiết.")
  }

  const response = await authenticatedApi.get<BaseResponse<StudentSessionDetail>>(
    `/v1/sessions/student/details/${normalizedId}`,
  )

  const detail = response.data.data
  if (!detail) {
    throw new Error("Máy chủ không trả về thông tin chi tiết buổi học.")
  }

  return detail
}

const getTutorSessionDetail = async (sessionId: string): Promise<TutorSessionDetail> => {
  const normalizedId = sessionId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã buổi dạy để tải chi tiết.")
  }

  const response = await authenticatedApi.get<BaseResponse<TutorSessionDetail>>(
    `/v1/sessions/tutor/details/${normalizedId}`,
  )
  const detail = response.data.data
  if (!detail) {
    throw new Error("Máy chủ không trả về thông tin chi tiết buổi dạy.")
  }
  return detail
}

type ApiStatusResponse<T = null> =
  | BaseResponse<T>
  | {
      status: string
      message: string
      metadata?: BaseResponse<null>["metadata"]
      data?: T
    }

const createSession = async (payload: CreateSessionPayload): Promise<void> => {
  const response = await authenticatedApi.post<ApiStatusResponse<SessionSummary | null>>("/v1/sessions", payload)
  const { status, message } = response.data ?? {}

  if (typeof status !== "string" || status.toLowerCase() !== "success") {
    throw new Error(message || "Máy chủ từ chối tạo buổi học. Vui lòng thử lại.")
  }
}

const bookSession = async (payload: BookSessionPayload): Promise<QrCodeResponse> => {
  const sessionIds = payload.sessionIds?.map((id) => id?.trim()).filter((id): id is string => Boolean(id)) ?? []
  if (!sessionIds.length) {
    throw new Error("Vui lòng chọn ít nhất một buổi học để đặt.")
  }
  const response = await authenticatedApi.post<BaseResponse<QrCodeResponse>>("/v1/sessions/book", {
    sessionIds,
  })
  const qr = response.data.data
  if (!qr) {
    throw new Error("Máy chủ không trả về thông tin thanh toán.")
  }
  return qr
}

export type StudentRefundRequestPayload = {
  sessionId: string
  bankName: string
  accountName: string
  accountNumber: string
  reason: string
  acqId?: string | null
  shortName?: string | null
  logo?: string | null
}

export type CancelledStudentSession = {
  id: string
  name: string
}

const requestStudentRefund = async (payload: StudentRefundRequestPayload): Promise<void> => {
  const sessionId = payload?.sessionId?.trim()
  if (!sessionId) {
    throw new Error("Không tìm thấy mã buổi học để hủy.")
  }

  const response = await authenticatedApi.post<ApiStatusResponse<null>>("/v1/refunds", {
    sessionId,
    bankName: payload.bankName?.trim(),
    accountName: payload.accountName?.trim(),
    accountNumber: payload.accountNumber?.trim(),
    reason: payload.reason?.trim(),
    acqId: payload.acqId ?? null,
    shortName: payload.shortName ?? null,
    logo: payload.logo ?? null,
  })

  const { status, message } = response.data ?? {}

  if (typeof status !== "string" || status.toLowerCase() !== "success") {
    throw new Error(message || "Không thể gửi yêu cầu hoàn tiền. Vui lòng thử lại.")
  }
}

const getTutorWeeklySessions = async (
  tutorId: string,
  options: TutorWeeklySessionQueryOptions = {},
): Promise<SessionListResult> => {
  const normalizedTutorId = tutorId?.trim()
  if (!normalizedTutorId) {
    throw new Error("Không tìm thấy mã gia sư để tải lịch dạy.")
  }

  const page = options.page ?? 0
  const size = options.size ?? 3
  const filters = options.filters ?? {}

  const response = await authenticatedApi.get<BaseResponse<SessionSummary[]>>(
    `/v1/sessions/tutor/${normalizedTutorId}/weekly`,
    {
      params: {
        page,
        size,
        "filter.name": filters.name ?? null,
        "filter.subjectId": filters.subjectId ?? null,
        "filter.startDate": filters.startDate ?? null,
        "filter.endDate": filters.endDate ?? null,
        "filter.startHour": normalizeHour(filters.startHour),
        "filter.endHour": normalizeHour(filters.endHour),
        "filter.minPrice": filters.minPrice ?? null,
        "filter.maxPrice": filters.maxPrice ?? null,
      },
    },
  )

  const sessions = response.data.data ?? []
  const metadata = response.data.metadata ?? {}

  return {
    data: sessions,
    metadata: {
      page: metadata.page ?? page,
      size: metadata.size ?? size,
      total: metadata.total ?? sessions.length,
    },
  }
}

const getCancelledStudentSessions = async (): Promise<CancelledStudentSession[]> => {
  const response = await authenticatedApi.get<BaseResponse<CancelledStudentSession[]>>(
    "/v1/sessions/student/cancelled",
  )

  return response.data.data ?? []
}

const cancelStudentBookingHold = async (): Promise<void> => {
  const response = await authenticatedApi.patch<ApiStatusResponse<null>>(
    "/v1/sessions/student/cancelled",
  )

  const { status, message } = response.data ?? {}
  if (typeof status !== "string" || status.toLowerCase() !== "success") {
    throw new Error(message || "Không thể huỷ đơn hàng. Vui lòng thử lại.")
  }
}

const updateSessionStatus = async (sessionId: string, status: SessionStatus): Promise<SessionSummary> => {
  const normalizedId = sessionId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã buổi học để cập nhật.")
  }

  const response = await authenticatedApi.patch<BaseResponse<SessionSummary>>(`/v1/sessions/${normalizedId}`, {
    status,
  })

  const updated = response.data.data
  if (!updated) {
    throw new Error("Máy chủ không trả về thông tin buổi học sau khi cập nhật.")
  }
  return updated
}

type UpdateTutorSessionPayload = {
  status: SessionStatus
  images?: string[] | null
}

const updateTutorSessionStatus = async (
  sessionId: string,
  payload: UpdateTutorSessionPayload,
): Promise<void> => {
  const normalizedId = sessionId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã buổi dạy để cập nhật.")
  }

  const response = await authenticatedApi.patch<ApiStatusResponse<null>>(`/v1/sessions/tutor/${normalizedId}`, {
    status: payload.status,
    images: payload.images ?? null,
  })
  const { status: responseStatus, message } = response.data ?? {}

  if (typeof responseStatus !== "string" || responseStatus.toLowerCase() !== "success") {
    throw new Error(message || "Không thể cập nhật trạng thái buổi dạy. Vui lòng thử lại.")
  }
}

const cancelStudentSession = async (sessionId: string): Promise<void> => {
  const normalizedId = sessionId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã buổi học để hủy.")
  }

  const response = await authenticatedApi.patch<ApiStatusResponse<null>>(`/v1/sessions/student/${normalizedId}`)
  const { status, message } = response.data ?? {}
  if (typeof status !== "string" || status.toLowerCase() !== "success") {
    throw new Error(message || "Không thể hủy buổi học. Vui lòng thử lại.")
  }
}

const cancelTutorSession = async (sessionId: string): Promise<void> => {
  await updateTutorSessionStatus(sessionId, { status: "CANCELLED_BY_TUTOR" })
}

export type CreateSessionPayload = {
  name: string
  date: string
  startHour: string
  endHour: string
  price: number
  subjectId: string
  accountId: string
}

const sessionService = {
  getSessions,
  getStudentSessionDetail,
  getTutorSessionDetail,
  bookSession,
  createSession,
  cancelStudentSession,
  cancelTutorSession,
  getCancelledStudentSessions,
  cancelStudentBookingHold,
  requestStudentRefund,
  updateSessionStatus,
  updateTutorSessionStatus,
  getTutorWeeklySessions,
}

export type { SessionListResult, SessionStatus } from "../type/session"

export default sessionService
