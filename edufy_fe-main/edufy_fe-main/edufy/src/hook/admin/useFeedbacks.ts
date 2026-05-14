import { keepPreviousData, useQuery } from "@tanstack/react-query"
import adminFeedbackService from "@/src/service/admin/feedback"
import type { AdminFeedbackPage, AdminFeedbackSearchParams } from "@/src/type/admin/feedback"

const feedbackKeys = {
  list: (serialized: string) => ["admin-feedbacks", serialized] as const,
}

const serializeSearch = (params: AdminFeedbackSearchParams = {}) => {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || `${value}`.trim() === "") return
    sp.set(key, String(value))
  })
  return sp.toString()
}

export const useAdminFeedbacks = (params: AdminFeedbackSearchParams) => {
  const serialized = serializeSearch(params)
  return useQuery<AdminFeedbackPage>({
    queryKey: feedbackKeys.list(serialized),
    queryFn: () => adminFeedbackService.search(params),
    placeholderData: keepPreviousData,
  })
}
