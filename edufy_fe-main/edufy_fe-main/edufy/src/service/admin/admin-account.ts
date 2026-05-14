import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type {
  AdminAccount,
  AdminAccountMetrics,
  AdminAccountPage,
  AdminAccountPayload,
  AdminAccountSearchParams,
  AdminRole,
} from "@/src/type/admin/account"

const buildSearchParams = (params: AdminAccountSearchParams = {}) => {
  const sp = new URLSearchParams()
  const page = Math.max(0, params.page ?? 0)
  const size = Math.min(Math.max(1, params.size ?? 20), 200)
  sp.set("page", String(page))
  sp.set("size", String(size))
  sp.set("sort", params.sort?.trim() || "createdTimestamp,desc")
  if (params.keyword?.trim()) sp.set("keyword", params.keyword.trim())
  if (typeof params.enabled === "boolean") sp.set("enabled", String(params.enabled))
  if (typeof params.emailVerified === "boolean") sp.set("emailVerified", String(params.emailVerified))
  if (params.role?.trim()) sp.set("role", params.role.trim())
  return sp
}

const fallbackPage = (params: AdminAccountSearchParams = {}): AdminAccountPage => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: params.page ?? 0,
  size: params.size ?? 20,
})

const getDataOrThrow = <T>(res: BaseResponse<T | null>): T => {
  if (res.data == null) {
    throw new Error(res.message || "Không nhận được dữ liệu tài khoản admin.")
  }
  return res.data
}

export const adminAccountService = {
  async search(params: AdminAccountSearchParams = {}): Promise<AdminAccountPage> {
    const res = await authenticatedApi.get<BaseResponse<AdminAccountPage>>(`/v1/admin/accounts?${buildSearchParams(params).toString()}`)
    return res.data.data ?? fallbackPage(params)
  },

  async detail(id: string): Promise<AdminAccount> {
    const res = await authenticatedApi.get<BaseResponse<AdminAccount>>(`/v1/admin/accounts/${id}`)
    return getDataOrThrow(res.data)
  },

  async metrics(params: AdminAccountSearchParams = {}): Promise<AdminAccountMetrics> {
    const res = await authenticatedApi.get<BaseResponse<AdminAccountMetrics>>(
      `/v1/admin/accounts/metrics?${buildSearchParams(params).toString()}`,
    )
    return getDataOrThrow(res.data)
  },

  async create(payload: AdminAccountPayload): Promise<AdminAccount> {
    const body = {
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      password: payload.password,
      role: payload.role,
      sendVerifyEmail: payload.sendVerifyEmail ?? true,
    }
    const res = await authenticatedApi.post<BaseResponse<AdminAccount>>("/v1/admin/accounts", body)
    return getDataOrThrow(res.data)
  },

  async update(id: string, payload: AdminAccountPayload): Promise<AdminAccount> {
    const body = {
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
    }
    const res = await authenticatedApi.put<BaseResponse<AdminAccount>>(`/v1/admin/accounts/${id}`, body)
    return getDataOrThrow(res.data)
  },

  async setEnabled(id: string, enabled: boolean): Promise<void> {
    await authenticatedApi.patch(`/v1/admin/accounts/${id}/enable`, null, { params: { enabled } })
  },

  async verifyEmail(id: string): Promise<void> {
    await authenticatedApi.patch(`/v1/admin/accounts/${id}/verify-email`)
  },

  async updateRoles(id: string, roles: AdminRole[]): Promise<void> {
    await authenticatedApi.patch(`/v1/admin/accounts/${id}/roles`, roles)
  },
}

export default adminAccountService
