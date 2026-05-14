import { authenticatedApi } from "./api"
import type { BaseResponse } from "@/src/type/response"
import type { SubscriptionPlan, TutorSubscriptionEligibility, TutorSubscriptionQrResponse } from "@/src/type/subscription"

const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const response = await authenticatedApi.get<BaseResponse<SubscriptionPlan[]>>("/v1/subscriptions")
  return response.data.data ?? []
}

const generateTutorSubscriptionQr = async (payload: { tutorId: string; planId: string }): Promise<TutorSubscriptionQrResponse> => {
  const response = await authenticatedApi.post<BaseResponse<TutorSubscriptionQrResponse>>(
    "/v1/tutor/subscription/qrcode",
    payload,
  )

  if (!response.data.data) {
    throw new Error(response.data.message || "Không nhận được dữ liệu đăng ký.")
  }

  return response.data.data
}

const getTutorSubscriptionEligibility = async (tutorId: string): Promise<TutorSubscriptionEligibility> => {
  const response = await authenticatedApi.get<BaseResponse<TutorSubscriptionEligibility>>(
    `/v1/tutor/subscription/${tutorId}/eligibility`,
  )

  if (!response.data.data) {
    return {
      eligible: false,
      reason: null,
      endAt: null,
    }
  }

  return response.data.data
}

export const subscriptionService = {
  getSubscriptionPlans,
  generateTutorSubscriptionQr,
  getTutorSubscriptionEligibility,
}

export default subscriptionService
