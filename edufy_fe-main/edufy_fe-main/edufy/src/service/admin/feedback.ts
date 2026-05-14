import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type { AdminFeedbackPage, AdminFeedbackSearchParams } from "@/src/type/admin/feedback"

const buildSearchParams = (params: AdminFeedbackSearchParams = {}) => {
  const sp = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 20), 200)
  sp.set("page", String(page))
  sp.set("size", String(size))
  sp.set("sort", params.sort?.trim() || "createdDate,desc")

  const setIf = (key: string, value?: string | number | null) => {
    if (value !== undefined && value !== null && `${value}`.trim() !== "") {
      sp.set(key, String(value))
    }
  }

  setIf("tutorId", params.tutorId)
  setIf("studentId", params.studentId)
  setIf("keyword", params.keyword)
  setIf("minStar", params.minStar)
  setIf("maxStar", params.maxStar)
  setIf("createdFrom", params.createdFrom)
  setIf("createdTo", params.createdTo)

  return sp
}

export const adminFeedbackService = {
  async search(params: AdminFeedbackSearchParams = {}): Promise<AdminFeedbackPage> {
    const res = await authenticatedApi.get<BaseResponse<AdminFeedbackPage>>(
      `/v1/admin/feedbacks?${buildSearchParams(params).toString()}`,
    )
    if (!res.data.data) {
      throw new Error(res.data.message || "Không nhận được dữ liệu feedback.")
    }
    return res.data.data
  },
}

export default adminFeedbackService
