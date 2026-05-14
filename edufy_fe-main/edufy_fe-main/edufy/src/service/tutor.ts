import axios from "axios"

import authenticatedApi, { publicApi } from "./api"
import type { BaseResponse } from "@/src/type/response"
import type {
  CertificateAsset,
  TutorDetail,
  TutorDirectoryItem,
  TutorListQuery,
  TutorListResponse,
  TutorCvExtractionResponse,
  TutorProfile,
  PersonalizedTutorRecommendation,
  TutorEngagementStats,
  TopTutor,
  UpdateTutorProfilePayload,
} from "@/src/type/tutor"
import { buildTutorListQueryParams, DEFAULT_TUTOR_PAGE_SIZE, normalizeTutorDetail, normalizeTutorListResponse } from "../lib/tutor-normalizer"
import { uploadFileToS3 } from "./s3Upload"

const WEBHOOK_ENDPOINT = process.env.NEXT_PUBLIC_N8N_WEBHOOK_ENDPOINT;

const getTutorProfile = async (accountId: string): Promise<TutorProfile> => {
  const response = await authenticatedApi.get<BaseResponse<TutorProfile>>(
    `/v1/tutors/profile/${accountId}`,
  )
  return response.data.data!
}

const getTutorPreview = async (tutorId: string): Promise<TutorProfile> => {
  const response = await authenticatedApi.get<BaseResponse<TutorProfile>>(
    `/v1/tutors/preview/${tutorId}`,
  )
  return response.data.data!
}

const getTutorProfilePreview = async (tutorId: string): Promise<TutorProfile> => {
  const response = await authenticatedApi.get<BaseResponse<TutorProfile>>(
    `/v1/tutors/profile/preview/${tutorId}`,
  )
  return response.data.data!
}

const updateTutorProfile = async (profileId: string, payload: UpdateTutorProfilePayload): Promise<TutorProfile> => {
  const response = await authenticatedApi.put<BaseResponse<TutorProfile>>(
    `/v1/tutors/${profileId}`,
    payload,
  )
  return response.data.data!
}

const getTutorAvatar = async (): Promise<string | null> => {
  const response = await authenticatedApi.get<BaseResponse<string | null>>("/v1/tutors/avatar")
  const avatarUrl = response.data.data
  if (typeof avatarUrl !== "string") {
    return null
  }
  const trimmed = avatarUrl.trim()
  return trimmed.length > 0 ? trimmed : null
}

const submitTutorCv = async (
  file: File,
): Promise<TutorCvExtractionResponse> => {
  try {
    await uploadFileToS3(file, {
      directory: "tutor-cv",
    })

    const formData = new FormData()
    formData.append("cvFile", file)

    const response = await axios.post<TutorCvExtractionResponse>(
      WEBHOOK_ENDPOINT ?? "",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    )

    return response.data
  } catch (error: unknown | any) {
    if (error instanceof Error) {
      throw error
    }
    throw new Error("Không thể gửi CV. Vui lòng thử lại.")
  }
}

const persistTutorCertificates = async (
  _certificates: CertificateAsset[],
): Promise<void> => {
  return Promise.resolve()
}

const getPersonalizedTutors = async (userId: string): Promise<PersonalizedTutorRecommendation[]> => {
  const response = await authenticatedApi.get<BaseResponse<PersonalizedTutorRecommendation[]>>(
    `/v1/personalize/${userId}`,
  )
  return response.data.data ?? []
}

const getTutorEngagementStats = async (tutorId: string): Promise<TutorEngagementStats> => {
  const normalizedId = tutorId?.trim()
  if (!normalizedId) {
    throw new Error("Không tìm thấy mã gia sư để thống kê.")
  }
  const response = await authenticatedApi.get<BaseResponse<TutorEngagementStats | null>>(
    `/v1/tutors/${normalizedId}/metrics`,
  )
  if (!response.data.data) {
    throw new Error(response.data.message || "Không nhận được dữ liệu thống kê.")
  }
  return response.data.data
}

export type BookTutorSessionsPayload = {
  sessionIds: string[]
}

export type VietQrBookingResponse = {
  code: string
  desc: string
  data: {
    qrCode: string
    qrDataURL: string
  }
  expiresIn?: number | null
  expiresAt?: string | null
}

const bookTutorSessions = async (payload: BookTutorSessionsPayload) => {
  const response = await authenticatedApi.post<BaseResponse<VietQrBookingResponse>>(
    "/v1/sessions/book",
    payload,
  )

  return response.data
}

const getTutorList = async (query: TutorListQuery = {}): Promise<TutorListResponse> => {
  const params = buildTutorListQueryParams(query)
  const response = await authenticatedApi.get<BaseResponse<Partial<TutorDirectoryItem>[]>>("/v1/tutors", {
    params,
  })

  const fallbackPage = Number(params.page ?? 0) || 0
  const fallbackSize = Number(params.size ?? DEFAULT_TUTOR_PAGE_SIZE) || DEFAULT_TUTOR_PAGE_SIZE

  return normalizeTutorListResponse(response.data, fallbackPage, fallbackSize)
}

const getTutorDetail = async (id: string): Promise<TutorDetail> => {
  const response = await authenticatedApi.get<BaseResponse<Partial<TutorDirectoryItem> | null>>(
    `/v1/tutors/${id}`,
  )

  return normalizeTutorDetail(response.data)
}

const getTopTutors = async (): Promise<TopTutor[]> => {
  const response = await publicApi.get<BaseResponse<TopTutor[]>>("/v1/tutors/top/booked")
  return response.data.data ?? []
}

const getTopFavouriteTutors = async (): Promise<TopTutor[]> => {
  const response = await publicApi.get<BaseResponse<TopTutor[]>>("/v1/tutors/top/favorite")
  return response.data.data ?? []
}

const tutorService = {
  submitTutorCv,
  persistTutorCertificates,
  getTutorList,
  getTutorDetail,
  getTutorProfile,
  getTutorPreview,
  getTutorProfilePreview,
  updateTutorProfile,
  getTutorAvatar,
  bookTutorSessions,
  getPersonalizedTutors,
  getTutorEngagementStats,
  getTopTutors,
  getTopFavouriteTutors,
}

export default tutorService
