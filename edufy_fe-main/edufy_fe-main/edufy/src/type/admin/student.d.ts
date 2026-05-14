export type AdminStudentStatus = "VERIFIED" | "PENDING"

export interface StudentMetrics {
  totalSpent: number | null
  totalCompletedSessions: number
  totalCancelledSessions: number
  cancellationRate: number | null
  averageSessionPrice: number | null
  activeTutorsCount: number
  favouriteTutorsCount: number
  subscriptionStatus: string | null
  lastOrderDate: string | null
}

export interface AdminStudentSummary {
  id: string
  username: string | null
  email: string | null
  firstName: string | null
  lastName: string | null
  phone: string | null
  avatar: string | null
  dateOfBirth: string | null
  status: AdminStudentStatus
  verified: boolean
  vip: boolean
  highRisk: boolean
  locked: boolean
  createdDate: string | null
  lastModifiedDate: string | null
}

export interface AdminStudentDetail extends AdminStudentSummary {
  metrics: StudentMetrics | null
}

export interface StudentPageResult<T> {
  content: T[]
  totalElements: number
  totalPages: number
  page: number
  size: number
}

export interface StudentSearchParams {
  page?: number
  size?: number
  sort?: string
  search?: string | null
  statuses?: AdminStudentStatus[]
  createdFrom?: string | null
  createdTo?: string | null
  verified?: boolean | null
  vip?: boolean | null
  highRisk?: boolean | null
  locked?: boolean | null
}

export interface StudentStatusUpdatePayload {
  status: AdminStudentStatus
}

export interface StudentProfileUpdatePayload {
  firstName?: string | null
  lastName?: string | null
  phone?: string | null
  avatar?: string | null
  dateOfBirth?: string | null
  verified?: boolean | null
}
