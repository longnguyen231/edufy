export type RefundStatus = "PENDING" | "PENDING_PAYMENT" | "COMPLETED" | "REJECTED"

export interface RefundSummary {
  id: string
  studentName: string
  bankName: string
  accountName: string
  accountNumber: string
  amount: number
  reason: string
  status: RefundStatus
  reply?: string | null
  sessionId?: string | null
  shortName?: string | null
  logo?: string | null
  acqId?: string | null
  transferProofUrl?: string | null
  urlQr?: string | null
  urls?: string[] | null
}

export interface RefundDetailPaymentInfo {
  id: string
  bankName: string
  accountName: string
  accountNumber: string
  amount: number
  reason: string
  status: RefundStatus
  reply?: string | null
  shortName?: string | null
  logo?: string | null
  acqId?: string | null
  transferProofUrl?: string | null
  urlQr?: string | null
  images?: string[] | null
  urls?: string[] | null
}

export interface RefundDetailStudentInfo {
  id: string
  email: string
  username: string
  firstName: string
  lastName: string
  avatar: string | null
  phone: string | null
  dateOfBirth: string | null
  verified: boolean
}

export interface RefundDetailSessionInfo {
  id: string
  name: string
  date: string
  startHour: string
  endHour: string
  status: string | null
  price: number
  subjectId: string
  tutorId: string
}

export interface RefundDetailOrderItemInfo {
  id: string
  status: string
  price: number
}

export interface RefundDetailData {
  refund: RefundDetailPaymentInfo
  student: RefundDetailStudentInfo
  session: RefundDetailSessionInfo | null
  orderItem: RefundDetailOrderItemInfo | null
}

export interface RefundListMetadata {
  page: number
  size: number
  total: number
}

export interface RefundListResult {
  data: RefundSummary[]
  metadata: RefundListMetadata
}

export interface RefundListFilters {
  bankName?: string | null
  accountName?: string | null
  accountNumber?: string | null
  status?: RefundStatus | null
  minAmount?: number | null
  maxAmount?: number | null
}

export interface RefundQueryOptions {
  page?: number
  size?: number
  filters?: RefundListFilters
}

export type RefundApprovalStatus = Exclude<RefundStatus, "PENDING">
export type RefundRequestStatus =
	| "REFUND_REQUESTED"
	| "REFUND_APPROVED"
	| "REFUND_COMPLETED"
	| "REFUND_REJECTED"
	| "REFUND_CANCELLED"
	| string

export interface AdminRefundRequestItem {
	id: string
	tutorId: string
	planId: string
	status: RefundRequestStatus
	refundNote: string | null
	createdDate: string
	lastModifiedDate: string
	amount?: number | null
	tutorName?: string | null
	tutorEmail?: string | null
}
