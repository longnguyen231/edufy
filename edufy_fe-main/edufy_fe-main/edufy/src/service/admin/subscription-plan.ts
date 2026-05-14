import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type {
  AdminSubscriptionPlan,
  AdminSubscriptionPlanDetail,
  AdminSubscriptionPlanPage,
  AdminSubscriptionPlanPayload,
  AdminSubscriptionPlanSearchParams,
  PlanPopularityItem,
} from "@/src/type/admin/subscription-plan"
import type { DeletePayload } from "@/src/type/common"

const buildSearchParams = (params: AdminSubscriptionPlanSearchParams = {}) => {
  const searchParams = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 20), 200)

  searchParams.set("page", String(page))
  searchParams.set("size", String(size))
  searchParams.set("sort", params.sort?.trim() || "createdDate,desc")

  if (params.keyword?.trim()) {
    searchParams.set("keyword", params.keyword.trim())
  }
  if (typeof params.durationFrom === "number") {
    searchParams.set("durationFrom", String(params.durationFrom))
  }
  if (typeof params.durationTo === "number") {
    searchParams.set("durationTo", String(params.durationTo))
  }
  if (typeof params.weeklyMaxSessions === "number") {
    searchParams.set("weeklyMaxSessions", String(params.weeklyMaxSessions))
  }
  if (typeof params.searchBoostWeightFrom === "number") {
    searchParams.set("searchBoostWeightFrom", String(params.searchBoostWeightFrom))
  }
  if (typeof params.searchBoostWeightTo === "number") {
    searchParams.set("searchBoostWeightTo", String(params.searchBoostWeightTo))
  }
  if (params.refundAmountType) {
    searchParams.set("refundAmountType", params.refundAmountType)
  }
  if (typeof params.includeDeleted === "boolean") {
    searchParams.set("includeDeleted", String(params.includeDeleted))
  }

  return searchParams
}

const defaultPage = (params: AdminSubscriptionPlanSearchParams = {}): AdminSubscriptionPlanPage => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: params.page ?? 0,
  size: params.size ?? 20,
})

const getDataOrThrow = <T>(response: BaseResponse<T | null>): T => {
  if (response.data == null) {
    throw new Error(response.message || "Không nhận được dữ liệu gói đăng ký.")
  }
  return response.data
}

export const adminSubscriptionPlanService = {
  async search(params: AdminSubscriptionPlanSearchParams = {}): Promise<AdminSubscriptionPlanPage> {
    const res = await authenticatedApi.get<BaseResponse<AdminSubscriptionPlanPage>>(
      `/v1/admin/subscription-plans?${buildSearchParams(params).toString()}`,
    )
    return res.data.data ?? defaultPage(params)
  },

  async detail(id: string): Promise<AdminSubscriptionPlanDetail> {
    const res = await authenticatedApi.get<BaseResponse<AdminSubscriptionPlanDetail>>(
      `/v1/admin/subscription-plans/${id}`,
    )
    return getDataOrThrow(res.data)
  },

  async create(payload: AdminSubscriptionPlanPayload): Promise<AdminSubscriptionPlanDetail> {
    const res = await authenticatedApi.post<BaseResponse<AdminSubscriptionPlanDetail>>(
      "/v1/admin/subscription-plans",
      payload,
    )
    return getDataOrThrow(res.data)
  },

  async update(id: string, payload: Partial<AdminSubscriptionPlanPayload>): Promise<AdminSubscriptionPlanDetail> {
    const res = await authenticatedApi.put<BaseResponse<AdminSubscriptionPlanDetail>>(
      `/v1/admin/subscription-plans/${id}`,
      payload,
    )
    return getDataOrThrow(res.data)
  },

  async remove(id: string, payload?: DeletePayload): Promise<void> {
    await authenticatedApi.delete(`/v1/admin/subscription-plans/${id}`, { data: payload })
  },

  async restore(id: string): Promise<void> {
    await authenticatedApi.post(`/v1/admin/subscription-plans/${id}/restore`)
  },

  async popularity(limit = 5): Promise<PlanPopularityItem[]> {
    const res = await authenticatedApi.get<BaseResponse<PlanPopularityItem[]>>(
      "/v1/admin/subscription-plans/metrics/popularity",
      { params: { limit } },
    )
    return res.data.data ?? []
  },
}

export default adminSubscriptionPlanService
