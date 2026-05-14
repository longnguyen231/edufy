import { authenticatedApi, publicApi } from "./api"
import type { BaseResponse } from "@/src/type/response"
import type { Metadata } from "@/src/type/metadata"
import type {
  FeedbackAverageResponse,
  FeedbackCreatePayload,
  FeedbackQueryOptions,
  FeedbackUpdatePayload,
  TutorFeedback,
} from "@/src/type/feedback"

export type TutorFeedbackListResponse = {
  items: TutorFeedback[]
  metadata: Metadata
}

export type FeedbackListOptions = {
  page?: number
  size?: number
  tutorId?: string
  sessionId?: string
}

const mapFeedbackResponse = (
  rawItems: TutorFeedback[] | TutorFeedback | null | undefined,
  fallbackPage: number,
  fallbackSize: number,
  metadata: Metadata | undefined,
) => {
  const normalizedArray = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
  const items = normalizedArray.map((item) => ({
    ...item,
    star: typeof item.star === "number" ? item.star : Number(item.star) || 0,
  }))
  return {
    items,
    metadata: {
      code: metadata?.code ?? 200,
      requestId: metadata?.requestId ?? "",
      timestamp: metadata?.timestamp ?? new Date().toISOString(),
      page: metadata?.page ?? fallbackPage,
      size: metadata?.size ?? fallbackSize,
      total: metadata?.total ?? items.length,
    },
  }
}

const getTutorFeedbacks = async (options: FeedbackQueryOptions): Promise<TutorFeedbackListResponse> => {
  const page = options.page ?? 0
  const size = options.size ?? 10
  const normalizedId = options.tutorId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã gia sư để tải phản hồi.")
  }

  const response = await authenticatedApi.get<BaseResponse<TutorFeedback[] | null>>(`/v1/feedbacks`, {
    params: {
      page,
      size,
      tutorId: normalizedId,
    }
  })
  return mapFeedbackResponse(response.data.data, page, size, response.data.metadata)
}

const getSessionFeedbacks = async (options: FeedbackListOptions): Promise<TutorFeedbackListResponse> => {
  const page = options.page ?? 0
  const size = options.size ?? 10
  const normalizedSessionId = options.sessionId?.trim()
  if (!normalizedSessionId) {
    throw new Error("Không tìm thấy mã buổi học để tải phản hồi.")
  }

  const response = await authenticatedApi.get<BaseResponse<TutorFeedback[] | TutorFeedback | null>>(
    `/v1/feedbacks/${normalizedSessionId}`,
    {
      params: {
        page,
        size,
      },
    },
  )

  return mapFeedbackResponse(response.data.data, page, size, response.data.metadata)
}

const getTutorAverageRating = async (tutorId: string): Promise<FeedbackAverageResponse> => {
  const normalizedId = tutorId.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã gia sư để thống kê điểm trung bình.")
  }
  const response = await authenticatedApi.get<BaseResponse<FeedbackAverageResponse | null>>(
    `/v1/feedbacks/average/${normalizedId}`,
  )
  if (!response.data.data) {
    throw new Error(response.data.message || "Không nhận được dữ liệu thống kê rating.")
  }
  return response.data.data
}

const createTutorFeedback = async (payload: FeedbackCreatePayload): Promise<TutorFeedback> => {
  const normalizedSessionId = payload?.sessionId?.trim()
  if (!normalizedSessionId) {
    throw new Error("Không xác định được buổi học để gửi feedback.")
  }
  if (!payload?.studentAccId?.trim()) {
    throw new Error("Không tìm thấy mã học viên.")
  }

  const response = await authenticatedApi.post<BaseResponse<TutorFeedback | null>>(
    `/v1/feedbacks/${normalizedSessionId}`,
    {
      star: payload.star,
      studentAccId: payload.studentAccId,
      content: payload.content?.trim(),
    },
  )

  const data = response.data.data
  if (!data) {
    throw new Error(response.data.message || "Máy chủ không trả về dữ liệu feedback.")
  }
  return {
    ...data,
    star: typeof data.star === "number" ? data.star : Number(data.star) || 0,
  }
}

const updateTutorFeedback = async (payload: FeedbackUpdatePayload): Promise<TutorFeedback> => {
  const normalizedId = payload?.id?.trim()
  if (!normalizedId) {
    throw new Error("Không xác định được feedback để cập nhật.")
  }
  if (!payload?.studentAccId?.trim()) {
    throw new Error("Không tìm thấy mã học viên.")
  }
  const response = await authenticatedApi.put<BaseResponse<TutorFeedback | null>>(
    `/v1/feedbacks`,
    {
      id: normalizedId,
      star: payload.star,
      studentAccId: payload.studentAccId,
      content: payload.content?.trim(),
    },
  )
  const data = response.data.data
  if (!data) {
    throw new Error(response.data.message || "Máy chủ không trả về dữ liệu sau khi cập nhật.")
  }
  return {
    ...data,
    star: typeof data.star === "number" ? data.star : Number(data.star) || 0,
  }
}

const deleteTutorFeedback = async (feedbackId: string): Promise<void> => {
  const normalizedId = feedbackId?.trim()
  if (!normalizedId) {
    throw new Error("Không xác định được feedback để xóa.")
  }
  await authenticatedApi.delete<BaseResponse<null>>(`/v1/feedbacks/${normalizedId}`)
}

const feedbackService = {
  getTutorFeedbacks,
  getSessionFeedbacks,
  getTutorAverageRating,
  createTutorFeedback,
  updateTutorFeedback,
  deleteTutorFeedback,
}

export default feedbackService
