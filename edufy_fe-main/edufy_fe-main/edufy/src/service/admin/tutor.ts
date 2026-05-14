import { authenticatedApi } from "../api"
import { buildTimestampedName, exportFile } from "@/src/util/exportFile"
import type { BaseResponse } from "@/src/type/response"
import type {
  AdminTutorDetail,
  AdminTutorSummary,
  TutorPageResult,
  TutorProfileUpdatePayload,
  TutorSearchParams,
  TutorStatusUpdatePayload,
} from "@/src/type/admin/tutor"

const ensureId = (tutorId: string) => {
  const trimmed = tutorId?.trim()
  if (!trimmed) {
    throw new Error("Không xác định được gia sư.")
  }
  return trimmed
}

const sanitizePayload = <T extends Record<string, unknown>>(payload: T): Record<string, unknown> => {
  return Object.entries(payload).reduce<Record<string, unknown>>((acc, [key, value]) => {
    if (value !== undefined) {
      acc[key] = value
    }
    return acc
  }, {})
}

export const buildTutorSearchParams = (params: TutorSearchParams = {}) => {
  const searchParams = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 20), 200)

  searchParams.set("page", String(page))
  searchParams.set("size", String(size))
  searchParams.set("sort", params.sort?.trim() || "createdDate,desc")

  if (params.search && params.search.trim()) {
    searchParams.set("search", params.search.trim())
  }

  params.statuses
    ?.filter((status): status is NonNullable<typeof status> => Boolean(status))
    .forEach((status) => searchParams.append("statuses", status))
  params.subjectIds
    ?.filter((subjectId): subjectId is NonNullable<typeof subjectId> => Boolean(subjectId))
    .forEach((subjectId) => searchParams.append("subjectIds", subjectId))
  params.subscriptionStatuses
    ?.filter((status): status is NonNullable<typeof status> => Boolean(status))
    .forEach((status) => searchParams.append("subscriptionStatuses", status))
  params.planIds
    ?.filter((planId): planId is NonNullable<typeof planId> => Boolean(planId))
    .forEach((planId) => searchParams.append("planIds", planId))

  const setNumber = (key: string, value?: number | null) => {
    if (typeof value === "number" && !Number.isNaN(value)) {
      searchParams.set(key, String(value))
    }
  }

  const setBoolean = (key: string, value?: boolean | null) => {
    if (typeof value === "boolean") {
      searchParams.set(key, value ? "true" : "false")
    }
  }

  const setDate = (key: string, value?: string | null) => {
    if (value && value.trim()) {
      searchParams.set(key, value)
    }
  }

  setBoolean("verified", params.verified)

  setNumber("ratingFrom", params.ratingFrom)
  setNumber("ratingTo", params.ratingTo)

  setDate("createdFrom", params.createdFrom)
  setDate("createdTo", params.createdTo)

  return searchParams
}

const fallbackPage = (params: TutorSearchParams = {}): TutorPageResult<AdminTutorSummary> => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: params.page ?? 0,
  size: params.size ?? 20,
})

const getDataOrThrow = <T>(response: BaseResponse<T | null>): T => {
  if (response.data == null) {
    throw new Error(response.message || "Không thể tải dữ liệu gia sư.")
  }
  return response.data
}

const searchTutors = async (params: TutorSearchParams = {}): Promise<TutorPageResult<AdminTutorSummary>> => {
  const query = buildTutorSearchParams(params)
  const response = await authenticatedApi.get<BaseResponse<TutorPageResult<AdminTutorSummary>>>(
    `/v1/admin/tutors?${query.toString()}`,
  )

  return response.data.data ?? fallbackPage(params)
}

const getTutorDetail = async (tutorId: string): Promise<AdminTutorDetail> => {
  const response = await authenticatedApi.get<BaseResponse<AdminTutorDetail>>(`/v1/admin/tutors/${ensureId(tutorId)}`)
  return getDataOrThrow(response.data)
}

const updateTutorStatus = async (tutorId: string, payload: TutorStatusUpdatePayload): Promise<AdminTutorDetail> => {
  const response = await authenticatedApi.patch<BaseResponse<AdminTutorDetail>>(
    `/v1/admin/tutors/${ensureId(tutorId)}/status`,
    sanitizePayload(payload as unknown as Record<string, unknown>),
  )
  return getDataOrThrow(response.data)
}

const updateTutorProfile = async (
  tutorId: string,
  payload: TutorProfileUpdatePayload,
): Promise<AdminTutorDetail> => {
  const response = await authenticatedApi.put<BaseResponse<AdminTutorDetail>>(
    `/v1/admin/tutors/${ensureId(tutorId)}`,
    sanitizePayload(payload as unknown as Record<string, unknown>),
  )
  return getDataOrThrow(response.data)
}

const exportTutors = async (params: TutorSearchParams = {}): Promise<void> => {
  const query = buildTutorSearchParams(params)
  const filename = buildTimestampedName("tutors")
  await exportFile("/v1/admin/tutors/export", query, filename)
}

const tutorAdminService = {
  searchTutors,
  getTutorDetail,
  updateTutorStatus,
  updateTutorProfile,
  exportTutors,
}

export default tutorAdminService
