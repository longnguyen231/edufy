import authenticatedApi, { publicApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type { 
  TutorApplicationPayload, 
  TutorApplicationResponse, 
  TutorApplicationListItem 
} from "@/src/type/tutor-appilcation"

export const tutorApplicationApi = {
  async submitApplication(payload: TutorApplicationPayload) {
    const res = await publicApi.post<BaseResponse<TutorApplicationResponse>>(
      "/v1/tutor-applications",
      payload
    )
    return res.data.data
  },

  async getAllApplications() {
    const res = await authenticatedApi.get<BaseResponse<TutorApplicationListItem[]>>(
      "/tutor-applications"
    )
    const payload = res.data
    // BE returns plain list (no wrapper) in some environments; fall back accordingly
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const maybeWrapped = (payload as any)?.data
    if (Array.isArray(maybeWrapped)) return maybeWrapped
    if (Array.isArray(payload)) return payload as TutorApplicationListItem[]
    return []
  },

  async approveApplication(id: string) {
    const res = await publicApi.post<BaseResponse<void>>(
      `/tutors/${id}/approve`
    )
    return res.data
  },

  async rejectApplication(id: string, reason: string) {
    const res = await publicApi.post<BaseResponse<void>>(
      `/tutors/${id}/reject`,
      { reason }
    )
    return res.data
  },
}

export default tutorApplicationApi
