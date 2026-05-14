import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { UseQueryResult } from "@tanstack/react-query"
import { toast } from "sonner"

import studentAdminService from "@/src/service/admin/student"
import type {
  AdminStudentDetail,
  AdminStudentSummary,
  StudentPageResult,
  StudentProfileUpdatePayload,
  StudentSearchParams,
  StudentStatusUpdatePayload,
} from "@/src/type/admin/student"

const STUDENT_LIST_KEY = "admin-students"
const STUDENT_DETAIL_KEY = "admin-student-detail"

export const useAdminStudentList = (
  params: StudentSearchParams,
): UseQueryResult<StudentPageResult<AdminStudentSummary>> => {
  return useQuery<StudentPageResult<AdminStudentSummary>>({
    queryKey: [STUDENT_LIST_KEY, params],
    queryFn: () => studentAdminService.searchStudents(params),
    placeholderData: keepPreviousData,
  })
}

export const useAdminStudentDetail = (studentId?: string, enabled: boolean = true) => {
  return useQuery<AdminStudentDetail>({
    queryKey: [STUDENT_DETAIL_KEY, studentId],
    queryFn: () => studentAdminService.getStudentDetail(studentId!),
    enabled: Boolean(studentId) && enabled,
    staleTime: 1000 * 30,
  })
}

const invalidateStudentQueries = async (
  client: ReturnType<typeof useQueryClient>,
  studentId?: string,
) => {
  await Promise.all([
    client.invalidateQueries({ queryKey: [STUDENT_LIST_KEY] }),
    studentId ? client.invalidateQueries({ queryKey: [STUDENT_DETAIL_KEY, studentId] }) : Promise.resolve(),
  ])
}

type StudentStatusMutationPayload = {
  studentId: string
  payload: StudentStatusUpdatePayload
}

export const useUpdateStudentStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ studentId, payload }: StudentStatusMutationPayload) =>
      studentAdminService.updateStudentStatus(studentId, payload),
    onSuccess: async (_detail, variables) => {
      await invalidateStudentQueries(queryClient, variables.studentId)
      toast.success("Đã cập nhật trạng thái học viên.")
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật trạng thái học viên."
      toast.error(message)
    },
  })
}

type StudentProfileMutationPayload = {
  studentId: string
  payload: StudentProfileUpdatePayload
}

export const useUpdateStudentProfile = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ studentId, payload }: StudentProfileMutationPayload) =>
      studentAdminService.updateStudentProfile(studentId, payload),
    onSuccess: async (_detail, variables) => {
      await invalidateStudentQueries(queryClient, variables.studentId)
      toast.success("Đã cập nhật thông tin học viên.")
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật hồ sơ học viên."
      toast.error(message)
    },
  })
}

export const useExportStudents = () => {
  return useMutation({
    mutationFn: (params: StudentSearchParams) => studentAdminService.exportStudents(params),
  })
}

export const useStudentAdminActions = (studentId?: string) => {
  const queryClient = useQueryClient()

  const ensureStudent = () => {
    if (!studentId) {
      throw new Error("Không xác định được học viên.")
    }
    return studentId
  }

  const buildMutation = <T>(
    action: (id: string) => Promise<T>,
    successMessage: string,
  ) => {
    return useMutation({
      mutationFn: () => action(ensureStudent()),
      onSuccess: async () => {
        await invalidateStudentQueries(queryClient, studentId)
        toast.success(successMessage)
      },
      onError: (error: unknown) => {
        const message = error instanceof Error ? error.message : "Không thể thực hiện thao tác."
        toast.error(message)
      },
    })
  }

  const markVipMutation = buildMutation(
    (id) => studentAdminService.markStudentVip(id),
    "Đã đánh dấu học viên VIP.",
  )
  const markHighRiskMutation = buildMutation(
    (id) => studentAdminService.markStudentHighRisk(id),
    "Đã đánh dấu học viên nguy cơ cao.",
  )
  const lockMutation = buildMutation(
    (id) => studentAdminService.lockStudent(id),
    "Đã khoá tài khoản học viên.",
  )
  const unlockMutation = buildMutation(
    (id) => studentAdminService.unlockStudent(id),
    "Đã mở khoá tài khoản học viên.",
  )
  const resendVerificationMutation = useMutation({
    mutationFn: () => studentAdminService.resendStudentVerification(ensureStudent()),
    onSuccess: () => {
      toast.success("Đã gửi lại email xác minh.")
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể gửi lại email xác minh."
      toast.error(message)
    },
  })

  return {
    markVipMutation,
    markHighRiskMutation,
    lockMutation,
    unlockMutation,
    resendVerificationMutation,
  }
}
