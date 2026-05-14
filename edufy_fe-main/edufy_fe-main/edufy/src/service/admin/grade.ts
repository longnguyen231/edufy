import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type { AdminGrade, AdminGradePage, AdminGradePayload, AdminGradeSearchParams } from "@/src/type/admin/grade"
import type { DeletePayload } from "@/src/type/common"

const buildSearchParams = (params: AdminGradeSearchParams = {}) => {
  const sp = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 20), 200)
  sp.set("page", String(page))
  sp.set("size", String(size))
  sp.set("sort", params.sort?.trim() || "createdDate,desc")
  if (params.keyword?.trim()) sp.set("keyword", params.keyword.trim())
  return sp
}

const fallbackPage = (params: AdminGradeSearchParams = {}): AdminGradePage => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: params.page ?? 0,
  size: params.size ?? 20,
})

const getDataOrThrow = <T>(res: BaseResponse<T | null>): T => {
  if (res.data == null) {
    throw new Error(res.message || "Không nhận được dữ liệu khối lớp.")
  }
  return res.data
}

export const adminGradeService = {
  async search(params: AdminGradeSearchParams = {}): Promise<AdminGradePage> {
    const res = await authenticatedApi.get<BaseResponse<AdminGradePage>>(
      `/v1/admin/grades?${buildSearchParams(params).toString()}`,
    )
    return res.data.data ?? fallbackPage(params)
  },

  async create(payload: AdminGradePayload): Promise<AdminGrade> {
    const res = await authenticatedApi.post<BaseResponse<AdminGrade>>("/v1/admin/grades", payload)
    return getDataOrThrow(res.data)
  },

  async update(id: string, payload: AdminGradePayload): Promise<AdminGrade> {
    const res = await authenticatedApi.put<BaseResponse<AdminGrade>>(`/v1/admin/grades/${id}`, payload)
    return getDataOrThrow(res.data)
  },

  async remove(id: string, payload?: DeletePayload): Promise<void> {
    await authenticatedApi.delete(`/v1/admin/grades/${id}`, { data: payload })
  },
}

export default adminGradeService
