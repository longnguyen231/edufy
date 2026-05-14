import { authenticatedApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type { AdminAccount } from "@/src/type/admin/account"
import type { ChangePasswordPayload } from "@/src/type/auth"

export const adminProfileService = {
  async getProfile(id: string): Promise<AdminAccount> {
    const res = await authenticatedApi.get<BaseResponse<AdminAccount>>(`/v1/admin/accounts/${id}`)
    if (!res.data.data) throw new Error(res.data.message || "Không tải được hồ sơ.")
    return res.data.data
  },
  async updateProfile(id: string, payload: Partial<AdminAccount>): Promise<AdminAccount> {
    const res = await authenticatedApi.put<BaseResponse<AdminAccount>>(`/v1/admin/accounts/${id}`, {
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
    })
    if (!res.data.data) throw new Error(res.data.message || "Không cập nhật được hồ sơ.")
    return res.data.data
  },
  async changePassword(payload: ChangePasswordPayload): Promise<string> {
    // BE chưa có endpoint riêng cho admin; giả định /v1/auth/admin/change-password
    const res = await authenticatedApi.post<BaseResponse<string>>("/v1/auth/admin/change-password", payload)
    return res.data.message ?? "Đã đổi mật khẩu"
  },
}

export default adminProfileService
