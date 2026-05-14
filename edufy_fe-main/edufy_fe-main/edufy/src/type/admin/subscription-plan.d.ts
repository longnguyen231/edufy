import type { PageResponse } from "./session"

export type RefundAmountType = "PERCENT" | "FIXED" | null

export interface AdminSubscriptionPlan {
  id: string
  code: string
  name: string
  description?: string | null
  durationMonths: number
  weeklyMaxSessions: number
  depositAmount: number
  searchBoostWeight: number
  refundEligibilityDays: number
  refundAmountType: RefundAmountType
  refundAmountValue: number
  isDeleted?: boolean | null
  createdDate?: string | null
  lastModifiedDate?: string | null
}

export interface AdminSubscriptionPlanMetrics {
  totalRegistrations: number
  activeCount: number
  pendingPaymentCount: number
  refundedCount: number
  currentUsageCount: number
}

export interface AdminSubscriptionPlanDetail extends AdminSubscriptionPlan {
  metrics?: AdminSubscriptionPlanMetrics | null
}

export interface AdminSubscriptionPlanPayload {
  code: string
  name: string
  description?: string | null
  durationMonths: number
  weeklyMaxSessions: number
  depositAmount: number
  searchBoostWeight: number
  refundEligibilityDays: number
  refundAmountType: RefundAmountType
  refundAmountValue: number
}

export interface AdminSubscriptionPlanSearchParams {
  keyword?: string
  durationFrom?: number
  durationTo?: number
  weeklyMaxSessions?: number
  searchBoostWeightFrom?: number
  searchBoostWeightTo?: number
  refundAmountType?: RefundAmountType
  includeDeleted?: boolean
  page?: number
  size?: number
  sort?: string
}

export interface PlanPopularityItem {
  plan: AdminSubscriptionPlan
  totalRegistrations: number
}

export type AdminSubscriptionPlanPage = PageResponse<AdminSubscriptionPlan>
