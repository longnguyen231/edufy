import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import adminUserService from "@/src/service/admin/admin-user"
import type { AdminRealmUserList, AdminRealmUserSearchParams } from "@/src/type/admin/user"
import type { AdminScope } from "@/src/util/admin-access"
import { extractServerMessage } from "@/src/util/error"

const serialize = (params: AdminRealmUserSearchParams = {}) => {
  const sp = new URLSearchParams()
  if (params.page !== undefined) sp.set("page", String(params.page))
  if (params.size !== undefined) sp.set("size", String(params.size))
  if (params.keyword?.trim()) sp.set("keyword", params.keyword.trim())
  if (typeof params.enabled === "boolean") sp.set("enabled", String(params.enabled))
  if (params.role?.trim()) sp.set("role", params.role.trim())
  return sp.toString()
}

type UseAdminUsersOptions = { scope?: AdminScope | null }

export const useAdminUsers = (params: AdminRealmUserSearchParams = {}, options?: UseAdminUsersOptions) => {
  const serialized = serialize(params)
  const scopeKey = options?.scope ?? "default"
  return useQuery<AdminRealmUserList>({
    queryKey: ["admin-users", serialized, scopeKey],
    queryFn: () => (options?.scope === "account" ? adminUserService.searchAccount(params) : adminUserService.search(params)),
    placeholderData: keepPreviousData,
  })
}

type ToggleAction = "enable" | "disable"
type TogglePayload = { id: string; action: ToggleAction }
type ResetPasswordPayload = { id: string; newPassword: string }

export const useToggleAdminUser = () => {
  const queryClient = useQueryClient()
  return useMutation<void, unknown, TogglePayload>({
    mutationFn: ({ id, action }) =>
      action === "enable" ? adminUserService.enable(id) : adminUserService.disable(id),
    onSuccess: async (_data, variables) => {
      toast.success(variables.action === "enable" ? "Đã mở khóa tài khoản" : "Đã khóa tài khoản")
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] })
    },
    onError: (error) => {
      toast.error(extractServerMessage(error))
    },
  })
}

export const useResetAdminPassword = () => {
  return useMutation<void, unknown, ResetPasswordPayload>({
    mutationFn: ({ id, newPassword }) => adminUserService.resetPassword(id, { newPassword }),
    onSuccess: () => {
      toast.success("Đã đặt lại mật khẩu cho tài khoản")
    },
    onError: (error) => {
      toast.error(extractServerMessage(error))
    },
  })
}

export default useAdminUsers
