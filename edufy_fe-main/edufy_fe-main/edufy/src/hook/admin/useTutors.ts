import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"

import tutorAdminService from "@/src/service/admin/tutor"
import type {
  AdminTutorDetail,
  AdminTutorSummary,
  TutorPageResult,
  TutorProfileUpdatePayload,
  TutorSearchParams,
  TutorStatusUpdatePayload,
} from "@/src/type/admin/tutor"

const TUTOR_LIST_KEY = "admin-tutors"
const TUTOR_DETAIL_KEY = "admin-tutor-detail"

export const useAdminTutorList = (
  params: TutorSearchParams,
): UseQueryResult<TutorPageResult<AdminTutorSummary>> => {
  return useQuery<TutorPageResult<AdminTutorSummary>>({
    queryKey: [TUTOR_LIST_KEY, params],
    queryFn: () => tutorAdminService.searchTutors(params),
    placeholderData: keepPreviousData,
  })
}

export const useAdminTutorDetail = (tutorId?: string, enabled: boolean = true) => {
  return useQuery<AdminTutorDetail>({
    queryKey: [TUTOR_DETAIL_KEY, tutorId],
    queryFn: () => tutorAdminService.getTutorDetail(tutorId!),
    enabled: Boolean(tutorId) && enabled,
    staleTime: 1000 * 30,
  })
}

const invalidateTutorQueries = async (
  client: ReturnType<typeof useQueryClient>,
  tutorId?: string,
) => {
  await Promise.all([
    client.invalidateQueries({ queryKey: [TUTOR_LIST_KEY] }),
    tutorId ? client.invalidateQueries({ queryKey: [TUTOR_DETAIL_KEY, tutorId] }) : Promise.resolve(),
  ])
}

type TutorStatusMutationPayload = {
  tutorId: string
  payload: TutorStatusUpdatePayload
}

export const useUpdateTutorStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ tutorId, payload }: TutorStatusMutationPayload) =>
      tutorAdminService.updateTutorStatus(tutorId, payload),
    onSuccess: async (detail, variables) => {
      await invalidateTutorQueries(queryClient, variables.tutorId)
      const nextStatus = detail.status.toLowerCase()
      toast.success(`Đã cập nhật trạng thái gia sư sang ${nextStatus}.`)
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật trạng thái gia sư."
      toast.error(message)
    },
  })
}

type TutorProfileMutationPayload = {
  tutorId: string
  payload: TutorProfileUpdatePayload
}

export const useUpdateTutorProfile = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ tutorId, payload }: TutorProfileMutationPayload) =>
      tutorAdminService.updateTutorProfile(tutorId, payload),
    onSuccess: async (_detail, variables) => {
      await invalidateTutorQueries(queryClient, variables.tutorId)
      toast.success("Đã cập nhật thông tin gia sư.")
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật hồ sơ gia sư."
      toast.error(message)
    },
  })
}

export const useExportTutors = () => {
  return useMutation({
    mutationFn: (params: TutorSearchParams) => tutorAdminService.exportTutors(params),
  })
}
