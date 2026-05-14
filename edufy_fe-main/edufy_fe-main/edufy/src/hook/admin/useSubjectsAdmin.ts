import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import adminSubjectService from "@/src/service/admin/subject-admin"
import { extractServerMessage } from "@/src/util/error"
import type { AdminSubjectPage, AdminSubjectPayload, AdminSubjectSearchParams } from "@/src/type/admin/subject-admin"
import type { DeletePayload } from "@/src/type/common"

const subjectKeys = {
  list: (serialized: string) => ["admin-subjects", serialized] as const,
}

const serialize = (params: AdminSubjectSearchParams = {}) => {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || `${value}`.trim() === "") return
    sp.set(key, String(value))
  })
  return sp.toString()
}

export const useAdminSubjects = (params: AdminSubjectSearchParams) => {
  const serialized = serialize(params)
  return useQuery<AdminSubjectPage>({
    queryKey: subjectKeys.list(serialized),
    queryFn: () => adminSubjectService.search(params),
    placeholderData: keepPreviousData,
  })
}

const invalidateSubjects = async (client: ReturnType<typeof useQueryClient>) => {
  await client.invalidateQueries({ queryKey: ["admin-subjects"] })
}

export const useCreateSubject = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: AdminSubjectPayload) => adminSubjectService.create(payload),
    onSuccess: async () => {
      toast.success("Đã tạo môn học mới")
      await invalidateSubjects(queryClient)
    },
    onError: (error: unknown) => toast.error(extractServerMessage(error)),
  })
}

export const useUpdateSubject = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminSubjectPayload }) =>
      adminSubjectService.update(id, payload),
    onSuccess: async () => {
      toast.success("Đã cập nhật môn học")
      await invalidateSubjects(queryClient)
    },
    onError: (error: unknown) => toast.error(extractServerMessage(error)),
  })
}

export const useDeleteSubject = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload?: DeletePayload }) => adminSubjectService.remove(id, payload),
    onSuccess: async () => {
      toast.success("Đã đưa vào Recycle Bin")
      await invalidateSubjects(queryClient)
    },
    onError: (error: unknown) => toast.error(extractServerMessage(error)),
  })
}
