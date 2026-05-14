export type PayrollStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED"

export interface TutorPayrollSummary {
  id: string
  tutorId?: string | null
  tutorName?: string | null
  bankName: string
  accountName: string
  accountNumber: string
  bankBin?: string | null
  shortName?: string | null
  logo?: string | null
  amount: number
  totalAmount?: number | null
  month: number
  year: number
  status: PayrollStatus
  tutorReason?: string | null
  adminReason?: string | null
  tutorUrls?: string[] | null
  urls?: string[] | null
  createdAt?: string | null
  updatedAt?: string | null
}

export interface TutorPayrollDetail extends TutorPayrollSummary {}

export interface TutorPayrollSessionItem {
  id: string
  name: string
  date?: string | null
  subjectId?: string | null
  subjectName?: string | null
  startDate: string
  endDate?: string | null
  startHour: string
  endHour: string
  price: number
  status?: string | null
  tutor?: {
    id: string
    username: string
    avatar: string | null
  } | null
}

export interface TutorPayrollListMetadata {
  page: number
  size: number
  total: number
}

export interface TutorPayrollListResult {
  data: TutorPayrollSummary[]
  metadata: TutorPayrollListMetadata
}

export interface TutorPayrollListFilters {
  bankName?: string | null
  accountName?: string | null
  accountNumber?: string | null
  status?: PayrollStatus | null
  minAmount?: number | null
  maxAmount?: number | null
  month?: number | null
  year?: number | null
}

export interface TutorPayrollQueryOptions {
  page?: number
  size?: number
  filters?: TutorPayrollListFilters
}

export interface TutorPayrollSessionListFilters {
  name?: string | null
  subjectId?: string | null
  startDate?: string | null
  endDate?: string | null
  startHour?: string | null
  endHour?: string | null
  minPrice?: number | null
  maxPrice?: number | null
}

export interface TutorPayrollSessionQueryOptions {
  page?: number
  size?: number
  filters?: TutorPayrollSessionListFilters
}

export interface TutorPayrollSessionListMetadata {
  page: number
  size: number
  total: number
}

export interface TutorPayrollSessionListResult {
  data: TutorPayrollSessionItem[]
  metadata: TutorPayrollSessionListMetadata
}

export interface TutorPayrollPaymentInfo {
  accountName: string
  accountNumber: string
  bankName: string
  bankBin?: string | null
  shortName?: string | null
  logo?: string | null
  totalAmount: number
  qrCode?: {
    code?: string | null
    desc?: string | null
    data?: {
      qrCode?: string | null
      qrDataURL?: string | null
    } | null
    expiresIn?: number | null
  } | null
}

export type TutorPayrollAttachment = string

export interface TutorPayrollRequestPayload {
  month: number
  year: number
  tutorReason?: string | null
  bankName: string
  accountName: string
  accountNumber: string
  acqId: string
  shortName?: string | null
  logo?: string | null
}

export interface TutorMonthlyStatistic {
  month: number
  year: number
  totalSessions: number
  totalAmount: number
}

export interface TutorMonthlySession {
  id: string
  name: string
  date: string
  startHour: string
  endHour: string
  price: number
  subjectName?: string | null
  status?: string | null
}
