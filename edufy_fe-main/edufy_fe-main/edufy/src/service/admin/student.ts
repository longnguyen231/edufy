import { authenticatedApi } from "../api"
import { buildTimestampedName, exportFile } from "@/src/util/exportFile"
import type { BaseResponse } from "@/src/type/response"
import type {
  AdminStudentDetail,
  AdminStudentSummary,
  StudentPageResult,
  StudentProfileUpdatePayload,
  StudentSearchParams,
  StudentStatusUpdatePayload,
} from "@/src/type/admin/student"

const ensureId = (studentId: string) => {
  const trimmed = studentId?.trim()
  if (!trimmed) {
    throw new Error("Không xác định được học viên.")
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

const buildSearchParams = (params: StudentSearchParams = {}) => {
  const searchParams = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 20), 200)

  searchParams.set("page", String(page))
  searchParams.set("size", String(size))
  searchParams.set("sort", params.sort?.trim() || "createdDate,desc")

  if (params.search && params.search.trim().length > 0) {
    searchParams.set("search", params.search.trim())
  }

  params.statuses
    ?.filter((status): status is NonNullable<typeof status> => Boolean(status))
    .forEach((status) => searchParams.append("statuses", status))

  const setDate = (key: string, value?: string | null) => {
    if (value && value.trim()) {
      searchParams.set(key, value)
    }
  }

  const setBoolean = (key: string, value?: boolean | null) => {
    if (typeof value === "boolean") {
      searchParams.set(key, value ? "true" : "false")
    }
  }

  setDate("createdFrom", params.createdFrom)
  setDate("createdTo", params.createdTo)
  setBoolean("verified", params.verified)
  setBoolean("vip", params.vip)
  setBoolean("highRisk", params.highRisk)
  setBoolean("locked", params.locked)

  return searchParams
}

const fallbackPage = (params: StudentSearchParams = {}): StudentPageResult<AdminStudentSummary> => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: params.page ?? 0,
  size: params.size ?? 20,
})

const getDataOrThrow = <T>(response: BaseResponse<T | null>): T => {
  if (response.data == null) {
    throw new Error(response.message || "Không thể tải dữ liệu học viên.")
  }
  return response.data
}

const searchStudents = async (
  params: StudentSearchParams = {},
): Promise<StudentPageResult<AdminStudentSummary>> => {
  const query = buildSearchParams(params)
  const response = await authenticatedApi.get<BaseResponse<StudentPageResult<AdminStudentSummary>>>(
    `/v1/admin/students?${query.toString()}`,
  )
  return response.data.data ?? fallbackPage(params)
}

const getStudentDetail = async (studentId: string): Promise<AdminStudentDetail> => {
  const response = await authenticatedApi.get<BaseResponse<AdminStudentDetail>>(
    `/v1/admin/students/${ensureId(studentId)}`,
  )
  return getDataOrThrow(response.data)
}

const updateStudentStatus = async (
  studentId: string,
  payload: StudentStatusUpdatePayload,
): Promise<AdminStudentDetail> => {
  const response = await authenticatedApi.patch<BaseResponse<AdminStudentDetail>>(
    `/v1/admin/students/${ensureId(studentId)}/status`,
    sanitizePayload(payload as unknown as Record<string, unknown>),
  )
  return getDataOrThrow(response.data)
}

const updateStudentProfile = async (
  studentId: string,
  payload: StudentProfileUpdatePayload,
): Promise<AdminStudentDetail> => {
  const response = await authenticatedApi.put<BaseResponse<AdminStudentDetail>>(
    `/v1/admin/students/${ensureId(studentId)}`,
    sanitizePayload(payload as unknown as Record<string, unknown>),
  )
  return getDataOrThrow(response.data)
}

const exportStudents = async (params: StudentSearchParams = {}): Promise<void> => {
  const query = buildSearchParams(params)
  const filename = buildTimestampedName("students")
  await exportFile("/v1/admin/students/export", query, filename)
}

const markStudentVip = async (studentId: string): Promise<AdminStudentDetail> => {
  const response = await authenticatedApi.patch<BaseResponse<AdminStudentDetail>>(
    `/v1/admin/students/${ensureId(studentId)}/vip`,
    null,
  )
  return getDataOrThrow(response.data)
}

const markStudentHighRisk = async (studentId: string): Promise<AdminStudentDetail> => {
  const response = await authenticatedApi.patch<BaseResponse<AdminStudentDetail>>(
    `/v1/admin/students/${ensureId(studentId)}/high-risk`,
    null,
  )
  return getDataOrThrow(response.data)
}

const lockStudent = async (studentId: string): Promise<AdminStudentDetail> => {
  const response = await authenticatedApi.patch<BaseResponse<AdminStudentDetail>>(
    `/v1/admin/students/${ensureId(studentId)}/lock`,
    null,
  )
  return getDataOrThrow(response.data)
}

const unlockStudent = async (studentId: string): Promise<AdminStudentDetail> => {
  const response = await authenticatedApi.patch<BaseResponse<AdminStudentDetail>>(
    `/v1/admin/students/${ensureId(studentId)}/unlock`,
    null,
  )
  return getDataOrThrow(response.data)
}

const resendStudentVerification = async (studentId: string): Promise<void> => {
  await authenticatedApi.post<BaseResponse<null>>(`/v1/admin/students/${ensureId(studentId)}/resend-verification`, null)
}

const studentAdminService = {
  searchStudents,
  getStudentDetail,
  updateStudentStatus,
  updateStudentProfile,
  exportStudents,
  markStudentVip,
  markStudentHighRisk,
  lockStudent,
  unlockStudent,
  resendStudentVerification,
}

export default studentAdminService
