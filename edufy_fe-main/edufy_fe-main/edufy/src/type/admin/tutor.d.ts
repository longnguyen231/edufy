export type AdminTutorStatus = "PENDING" | "ACTIVE" | "SUSPENDED" | "BANNED"

export type AdminTutorSubscriptionStatus =
  | "PENDING_PAYMENT"
  | "ACTIVE"
  | "EXPIRED"
  | "REFUND_REQUESTED"
  | "REFUNDED"
  | "REFUNDED_REJECTED"
  | "CANCELLED"
  | "FAILED"

export interface AdminTutorSubject {
  id: string
  name: string
  title?: string | null
}

export interface AdminTutorSubscription {
  id: string
  planId?: string | null
  status: AdminTutorSubscriptionStatus
  startAt?: string | null
  endAt?: string | null
  refundDeadlineAt?: string | null
  durationMonthsSnapshot?: number | null
  weeklySessionCapSnapshot?: number | null
  boostWeightSnapshot?: number | null
  priceSnapshot?: number | null
}

export interface AdminTutorSubscriptionPlan {
  id: string
  code: string
  name: string
  description?: string | null
  durationMonths?: number | null
  weeklyMaxSessions?: number | null
  depositAmount?: number | null
  searchBoostWeight?: number | null
  refundEligibilityDays?: number | null
  refundAmountType?: "PERCENT" | "FIXED" | null
  refundAmountValue?: number | null
}

export interface TutorMetrics {
  totalSessions: number
  completedSessions: number
  upcomingSessions: number
  cancelledSessions: number
  totalStudents: number
  favouriteCount: number
  totalRevenue: number | null
  refundedAmount: number | null
  averageSessionPrice: number | null
}

export interface AdminTutorSummary {
  id: string
  username: string | null
  email: string | null
  firstName: string | null
  lastName: string | null
  phoneNumber: string | null
  address: string | null
  gender: number | null
  status: AdminTutorStatus
  verified: boolean
  bannedUntil: string | null
  createdDate: string | null
  lastModifiedDate: string | null
  averageRating: number | null
  reviewCount: number | null
  subscriptionBoostWeight: number | null
  subjects: AdminTutorSubject[]
  currentSubscription: AdminTutorSubscription | null
}

export interface AdminTutorDetail extends AdminTutorSummary {
  dateOfBirth: string | null
  description: string | null
  avatar: string | null
  cvUrl: string | null
  metrics: TutorMetrics | null
  currentPlan: AdminTutorSubscriptionPlan | null
}

export interface TutorPageResult<T> {
  content: T[]
  totalElements: number
  totalPages: number
  page: number
  size: number
}

export interface TutorSearchParams {
  page?: number
  size?: number
  sort?: string
  search?: string
  statuses?: AdminTutorStatus[]
  subjectIds?: string[]
  verified?: boolean | null
  ratingFrom?: number | null
  ratingTo?: number | null
  createdFrom?: string | null
  createdTo?: string | null
  subscriptionStatuses?: AdminTutorSubscriptionStatus[]
  planIds?: string[]
}

export interface TutorStatusUpdatePayload {
  status: AdminTutorStatus
  bannedUntil?: string | null
}

export interface TutorProfileUpdatePayload {
  firstName?: string | null
  lastName?: string | null
  dateOfBirth?: string | null
  gender?: number | null
  phoneNumber?: string | null
  address?: string | null
  description?: string | null
  avatar?: string | null
  cvUrl?: string | null
  verified?: boolean | null
}
