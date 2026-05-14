import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import adminAccountService from "@/src/service/admin/admin-account"
import { extractServerMessage } from "@/src/util/error"
import type {
  AdminAccount,
  AdminAccountPage,
  AdminAccountPayload,
  AdminAccountSearchParams,
  AdminRole,
} from "@/src/type/admin/account"

const accountKeys = {
  list: (serialized: string) => ["admin-accounts", serialized] as const,
  metrics: (serialized: string) => ["admin-accounts-metrics", serialized] as const,
  detail: (id?: string) => ["admin-accounts-detail", id] as const,
}

const serialize = (params: AdminAccountSearchParams = {}) => {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || `${value}`.trim?.() === "") return
    sp.set(key, String(value))
  })
  return sp.toString()
}

export const useAdminAccountList = (params: AdminAccountSearchParams) => {
  const serialized = serialize(params)
  return useQuery<AdminAccountPage>({
    queryKey: accountKeys.list(serialized),
    queryFn: () => adminAccountService.search(params),
    placeholderData: keepPreviousData,
  })
}

export const useAdminAccountMetrics = (params: AdminAccountSearchParams) => {
  const serialized = serialize(params)
  return useQuery({
    queryKey: accountKeys.metrics(serialized),
    queryFn: () => adminAccountService.metrics(params),
  })
}

export const useAdminAccountDetail = (id?: string) => {
  return useQuery<AdminAccount>({
    queryKey: accountKeys.detail(id),
    queryFn: () => adminAccountService.detail(id as string),
    enabled: Boolean(id),
  })
}

const invalidateAll = async (client: ReturnType<typeof useQueryClient>, serialized?: string, id?: string) => {
  await Promise.all([
    client.invalidateQueries({ queryKey: ["admin-accounts"] }),
    serialized ? client.invalidateQueries({ queryKey: accountKeys.list(serialized) }) : Promise.resolve(),
    serialized ? client.invalidateQueries({ queryKey: accountKeys.metrics(serialized) }) : Promise.resolve(),
    id ? client.invalidateQueries({ queryKey: accountKeys.detail(id) }) : Promise.resolve(),
  ])
}

export const useCreateAdminAccount = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: AdminAccountPayload) => adminAccountService.create(payload),
    onSuccess: async () => {
      toast.success("Đã tạo tài khoản admin")
      await invalidateAll(client)
    },
    onError: (error) => toast.error(extractServerMessage(error)),
  })
}

export const useUpdateAdminAccount = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminAccountPayload }) => adminAccountService.update(id, payload),
    onSuccess: async (_data, vars) => {
      toast.success("Đã cập nhật tài khoản admin")
      await invalidateAll(client, undefined, vars.id)
    },
    onError: (error) => toast.error(extractServerMessage(error)),
  })
}

export const useToggleAdminAccount = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => adminAccountService.setEnabled(id, enabled),
    onSuccess: async (_data, vars) => {
      toast.success(vars.enabled ? "Đã kích hoạt tài khoản" : "Đã vô hiệu hóa tài khoản")
      await invalidateAll(client, undefined, vars.id)
    },
    onError: (error) => toast.error(extractServerMessage(error)),
  })
}

export const useVerifyAdminEmail = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminAccountService.verifyEmail(id),
    onSuccess: async (_data, id) => {
      toast.success("Đã xác minh email")
      await invalidateAll(client, undefined, id)
    },
    onError: (error) => toast.error(extractServerMessage(error)),
  })
}

export const useUpdateAdminRoles = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: AdminRole[] }) => adminAccountService.updateRoles(id, roles),
    onSuccess: async (_data, vars) => {
      toast.success("Đã cập nhật vai trò")
      await invalidateAll(client, undefined, vars.id)
    },
    onError: (error) => toast.error(extractServerMessage(error)),
  })
}
