import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"

export type RecycleBinRecord = {
  id: string
  entityId: string
  entityType: string
  displayName?: string | null
  deletedBy: string
  deletedAt: string
  module?: string | null
  reason?: string | null
  snapshot?: string | null
  dependencies?: string | null
  purgedAt?: string | null
  restoreState?: string | null
  restoreError?: string | null
}

export type RecycleBinPage = {
  content: RecycleBinRecord[]
  totalElements: number
  totalPages: number
  page: number
  size: number
}

export type RecycleBinFilter = {
  entityType?: string
  deletedBy?: string
  keyword?: string
  availableDeletedBy?: string[]
  deletedFrom?: string
  deletedTo?: string
  page?: number
  size?: number
  sort?: string
}

export const recycleBinService = {
  async search(params: RecycleBinFilter = {}): Promise<RecycleBinPage> {
    const search = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).length > 0) {
        search.set(key, String(value))
      }
    })
    const res = await authenticatedApi.get<BaseResponse<RecycleBinPage>>(`/v1/admin/recycle-bin?${search.toString()}`)
    return res.data.data ?? { content: [], totalElements: 0, totalPages: 0, page: params.page ?? 0, size: params.size ?? 20 }
  },

  async restore(entityType: string, id: string) {
    const res = await authenticatedApi.post<BaseResponse<RecycleBinRecord>>(
      `/v1/admin/recycle-bin/${entityType}/${id}/restore`,
    )
    return res.data.data
  },

  async purge(entityType: string, id: string) {
    await authenticatedApi.delete<BaseResponse<null>>(`/v1/admin/recycle-bin/${entityType}/${id}`)
  },
}

export default recycleBinService
