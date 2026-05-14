import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"

import adminGradeService from "@/src/service/admin/grade"
import { extractServerMessage } from "@/src/util/error"
import type { AdminGrade, AdminGradePayload, AdminGradeSearchParams, AdminGradePage } from "@/src/type/admin/grade"
import type { DeletePayload } from "@/src/type/common"

const gradeKeys = {
  list: (serialized: string) => ["admin-grades", serialized] as const,
}

const serialize = (params: AdminGradeSearchParams = {}) => {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || `${value}`.trim() === "") return
    sp.set(key, String(value))
  })
  return sp.toString()
}

export const useAdminGrades = (params: AdminGradeSearchParams): UseQueryResult<AdminGradePage> => {
  const serialized = serialize(params)
  return useQuery<AdminGradePage>({
    queryKey: gradeKeys.list(serialized),
    queryFn: () => adminGradeService.search(params),
    placeholderData: keepPreviousData,
  })
}

const invalidateGrades = async (client: ReturnType<typeof useQueryClient>) => {
  await client.invalidateQueries({ queryKey: ["admin-grades"] })
}

export const useCreateGrade = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AdminGradePayload) => adminGradeService.create(payload),
    onSuccess: async () => {
      toast.success("Đã tạo khối lớp mới")
      await invalidateGrades(queryClient)
    },
    onError: (error: unknown) => toast.error(extractServerMessage(error)),
  })
}

export const useUpdateGrade = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminGradePayload }) => adminGradeService.update(id, payload),
    onSuccess: async (grade) => {
      toast.success("Đã cập nhật khối lớp")
      await invalidateGrades(queryClient)
      return grade
    },
    onError: (error: unknown) => toast.error(extractServerMessage(error)),
  })
}

export const useDeleteGrade = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload?: DeletePayload }) => adminGradeService.remove(id, payload),
    onSuccess: async () => {
      toast.success("Đã đưa vào Recycle Bin")
      await invalidateGrades(queryClient)
    },
    onError: (error: unknown) => toast.error(extractServerMessage(error)),
  })
}
