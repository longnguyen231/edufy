import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type { AdminRealmUser, AdminRealmUserList, AdminRealmUserSearchParams } from "@/src/type/admin/user"
import type { Metadata } from "@/src/type/metadata"

const buildSearchParams = (params: AdminRealmUserSearchParams = {}) => {
  const sp = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 10), 100)
  sp.set("page", String(page))
  sp.set("size", String(size))
  if (params.keyword?.trim()) {
    sp.set("filter.keyword", params.keyword.trim())
  }
  if (typeof params.enabled === "boolean") {
    sp.set("filter.enabled", String(params.enabled))
  }
  if (params.role?.trim()) {
    sp.set("filter.role", params.role.trim())
  }
  return sp
}

const fallbackMetadata = (params: AdminRealmUserSearchParams = {}): Metadata => ({
  code: 200,
  requestId: "local",
  timestamp: new Date().toISOString(),
  page: params.page ?? 0,
  size: params.size ?? 10,
  total: undefined,
})

export const adminUserService = {
  async search(params: AdminRealmUserSearchParams = {}): Promise<AdminRealmUserList> {
    const query = buildSearchParams(params)
    const res = await authenticatedApi.get<BaseResponse<AdminRealmUser[]>>(`/v1/admin/users?${query.toString()}`)
    const items = res.data.data ?? []
    return {
      items,
      metadata: res.data.metadata ?? fallbackMetadata(params),
    }
  },

  async searchAccount(params: AdminRealmUserSearchParams = {}): Promise<AdminRealmUserList> {
    const query = buildSearchParams(params)
    const res = await authenticatedApi.get<BaseResponse<AdminRealmUser[]>>(`/v1/admin/users/account?${query.toString()}`)
    const items = res.data.data ?? []
    return {
      items,
      metadata: res.data.metadata ?? fallbackMetadata(params),
    }
  },

  async enable(id: string): Promise<void> {
    await authenticatedApi.post(`/v1/admin/users/${id}/enable`)
  },

  async disable(id: string): Promise<void> {
    await authenticatedApi.post(`/v1/admin/users/${id}/disable`)
  },

  async resetPassword(id: string, payload: { newPassword: string }): Promise<void> {
    await authenticatedApi.post(`/v1/admin/users/${id}/reset`, payload)
  },

  async getById(id: string): Promise<AdminRealmUser> {
    const res = await authenticatedApi.get<BaseResponse<AdminRealmUser>>(`/v1/admin/users/${id}`)
    return res.data.data as AdminRealmUser
  },
}

export default adminUserService
