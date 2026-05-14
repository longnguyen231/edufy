import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type { AdminSubject, AdminSubjectPage, AdminSubjectPayload, AdminSubjectSearchParams } from "@/src/type/admin/subject-admin"
import type { DeletePayload } from "@/src/type/common"

const buildSearchParams = (params: AdminSubjectSearchParams = {}) => {
  const sp = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 20), 200)
  sp.set("page", String(page))
  sp.set("size", String(size))
  sp.set("sort", params.sort?.trim() || "createdDate,desc")
  if (params.keyword?.trim()) sp.set("keyword", params.keyword.trim())
  if (params.gradeId?.trim()) sp.set("gradeId", params.gradeId.trim())
  return sp
}

const fallbackPage = (params: AdminSubjectSearchParams = {}): AdminSubjectPage => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: params.page ?? 0,
  size: params.size ?? 20,
})

const getDataOrThrow = <T>(res: BaseResponse<T | null>): T => {
  if (res.data == null) {
    throw new Error(res.message || "Không nhận được dữ liệu môn học.")
  }
  return res.data
}

export const adminSubjectService = {
  async search(params: AdminSubjectSearchParams = {}): Promise<AdminSubjectPage> {
    const res = await authenticatedApi.get<BaseResponse<AdminSubjectPage>>(
      `/v1/admin/subjects?${buildSearchParams(params).toString()}`,
    )
    return res.data.data ?? fallbackPage(params)
  },

  async create(payload: AdminSubjectPayload): Promise<AdminSubject> {
    const res = await authenticatedApi.post<BaseResponse<AdminSubject>>("/v1/admin/subjects", payload)
    return getDataOrThrow(res.data)
  },

  async update(id: string, payload: AdminSubjectPayload): Promise<AdminSubject> {
    const res = await authenticatedApi.put<BaseResponse<AdminSubject>>(`/v1/admin/subjects/${id}`, payload)
    return getDataOrThrow(res.data)
  },

  async remove(id: string, payload?: DeletePayload): Promise<void> {
    await authenticatedApi.delete(`/v1/admin/subjects/${id}`, { data: payload })
  },
}

export default adminSubjectService
