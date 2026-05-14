import { authenticatedApi } from "../api"

import type { BaseResponse } from "@/src/type/response"
import type {
  AdminSupportList,
  AdminSupportRequest,
  AdminSupportSearchParams,
  SupportEntityType,
  SupportStatus,
} from "@/src/type/admin/support"

const toArray = <T,>(value?: T | T[]): T[] => {
  if (!value) {
    return []
  }
  return Array.isArray(value) ? value : [value]
}

const buildSearchParams = (params: AdminSupportSearchParams = {}) => {
  const searchParams = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 10), 200)
  searchParams.set("page", String(page))
  searchParams.set("size", String(size))
  if (params.sort && params.sort.trim() !== "") {
    searchParams.set("sort", params.sort.trim())
  }

  const setFilter = (key: string, value?: string | null, extraKeys: string[] = []) => {
    if (!value) return
    const trimmed = value.trim()
    if (trimmed === "") return
    searchParams.set(`filter.${key}`, trimmed)
    extraKeys.forEach((extraKey) => {
      if (extraKey.trim() !== "") {
        searchParams.set(extraKey, trimmed)
      }
    })
  }

  const appendFilterValues = (key: string, values?: string | string[] | null) => {
    toArray(values).forEach((value) => {
      if (!value) return
      searchParams.append(`filter.${key}`, value)
    })
  }

  setFilter("keyword", params.keyword)
  appendFilterValues("entityTypes", params.entityTypes as SupportEntityType | SupportEntityType[] | undefined)
  appendFilterValues("statuses", params.statuses as SupportStatus | SupportStatus[] | undefined)
  setFilter("createdFrom", params.createdFrom)
  setFilter("createdTo", params.createdTo, ["createdTo"])

  return searchParams
}

const adminSupportService = {
  async search(params: AdminSupportSearchParams = {}): Promise<AdminSupportList> {
    const sp = buildSearchParams(params)
    const response = await authenticatedApi.get<BaseResponse<AdminSupportRequest[]>>(
      `/v1/supports?${sp.toString()}`,
    )

    const records = response.data.data ?? []
    const metadata = response.data.metadata || ({} as Partial<{ page: number; size: number; total: number }>)
    const rawPage = Number(metadata?.page)
    const rawSize = Number(metadata?.size)
    const rawTotal = Number(metadata?.total)

    const page = Number.isFinite(rawPage) ? rawPage : 0
    const size = Number.isFinite(rawSize) && rawSize > 0 ? rawSize : 10
    const total = Number.isFinite(rawTotal) && rawTotal >= 0 ? rawTotal : records.length
    const totalPages = size > 0 ? Math.max(1, Math.ceil(total / size)) : 1

    return {
      items: records,
      page,
      size,
      total,
      totalPages,
    }
  },
  async updateStatus(id: string, status: SupportStatus) {
    if (!id) {
      throw new Error("Thiếu mã yêu cầu hỗ trợ")
    }
    if (!status) {
      throw new Error("Thiếu trạng thái cần cập nhật")
    }
    await authenticatedApi.patch<BaseResponse<null>>(`/v1/supports/${id}`, { status })
  },
}

export default adminSupportService
