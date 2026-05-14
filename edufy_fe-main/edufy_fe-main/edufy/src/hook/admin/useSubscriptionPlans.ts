import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"

import adminSubscriptionPlanService from "@/src/service/admin/subscription-plan"
import { extractServerMessage } from "@/src/util/error"
import type {
  AdminSubscriptionPlanDetail,
  AdminSubscriptionPlanPayload,
  AdminSubscriptionPlanSearchParams,
  AdminSubscriptionPlanPage,
  PlanPopularityItem,
} from "@/src/type/admin/subscription-plan"
import type { DeletePayload } from "@/src/type/common"

const planKeys = {
  list: (serialized: string) => ["admin-subscription-plans", serialized] as const,
  detail: (id?: string) => ["admin-subscription-plan", id] as const,
  popularity: (limit: number) => ["admin-subscription-popularity", limit] as const,
}

const serializeSearch = (params: AdminSubscriptionPlanSearchParams = {}) => {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return
    sp.set(key, String(value))
  })
  return sp.toString()
}

export const useAdminSubscriptionPlanList = (
  params: AdminSubscriptionPlanSearchParams = {},
): UseQueryResult<AdminSubscriptionPlanPage> => {
  const serialized = serializeSearch(params)
  return useQuery<AdminSubscriptionPlanPage>({
    queryKey: planKeys.list(serialized),
    queryFn: () => adminSubscriptionPlanService.search(params),
    placeholderData: keepPreviousData,
  })
}

export const useAdminSubscriptionPlanDetail = (id?: string) => {
  return useQuery<AdminSubscriptionPlanDetail>({
    queryKey: planKeys.detail(id),
    queryFn: () => adminSubscriptionPlanService.detail(id as string),
    enabled: Boolean(id),
  })
}

export const useAdminSubscriptionPlanPopularity = (limit = 5): UseQueryResult<PlanPopularityItem[]> => {
  return useQuery<PlanPopularityItem[]>({
    queryKey: planKeys.popularity(limit),
    queryFn: () => adminSubscriptionPlanService.popularity(limit),
  })
}

const invalidatePlans = async (queryClient: ReturnType<typeof useQueryClient>, id?: string) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin-subscription-plans"] }),
    id ? queryClient.invalidateQueries({ queryKey: planKeys.detail(id) }) : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ["admin-subscription-popularity"] }),
  ])
}

export const useCreateSubscriptionPlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AdminSubscriptionPlanPayload) => adminSubscriptionPlanService.create(payload),
    onSuccess: async (detail) => {
      toast.success("Đã tạo gói đăng ký mới")
      await invalidatePlans(queryClient, detail.id)
    },
    onError: (error: unknown) => {
      toast.error(extractServerMessage(error))
    },
  })
}

export const useUpdateSubscriptionPlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<AdminSubscriptionPlanPayload> }) =>
      adminSubscriptionPlanService.update(id, payload),
    onSuccess: async (detail) => {
      toast.success("Đã cập nhật gói đăng ký")
      await invalidatePlans(queryClient, detail.id)
    },
    onError: (error: unknown) => {
      toast.error(extractServerMessage(error))
    },
  })
}

export const useDeleteSubscriptionPlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload?: DeletePayload }) => adminSubscriptionPlanService.remove(id, payload),
    onSuccess: async (_data, { id }) => {
      toast.success("Đã đưa vào Recycle Bin")
      await invalidatePlans(queryClient, id)
    },
    onError: (error: unknown) => {
      toast.error(extractServerMessage(error))
    },
  })
}

export const useRestoreSubscriptionPlan = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminSubscriptionPlanService.restore(id),
    onSuccess: async (_data, id) => {
      toast.success("Đã khôi phục gói đăng ký")
      await invalidatePlans(queryClient, id)
    },
    onError: (error: unknown) => {
      toast.error(extractServerMessage(error))
    },
  })
}
