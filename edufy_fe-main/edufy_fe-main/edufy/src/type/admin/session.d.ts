export type SessionStatus =
  | "PENDING"
  | "CONFIRMED"
  | "HOLDING"
  | "CANCELLED_BY_STUDENT"
  | "CANCELLED_BY_TUTOR"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "REFUND_PENDING"
  | "PARTIALLY_REFUND_PENDING"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED"
  | "CANCELLED"
  | "FAILED";

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

export interface SessionSummary {
  id: string;
  name: string;
  subjectName?: string | null;
  date?: string | null;
  startHour?: string | null;
  endHour?: string | null;
  price?: number | null;
  tutorId?: string | null;
  tutorName?: string | null;
  studentId?: string | null;
  studentName?: string | null;
  status?: SessionStatus | null;
  paymentStatus?: PaymentStatus | null;
  orderId?: string | null;
  orderStatus?: string | null;
  createdDate?: string | null;
  lastModifiedDate?: string | null;
  tutorFee?: number | null;
  platformFee?: number | null;
  // normalized fields for UI convenience
  scheduledAt?: string | null;
  durationMinutes?: number | null;
  lessonFee?: number | null;
  tutor?: SessionParticipant;
  student?: SessionParticipant;
}

export interface SessionParticipant {
  id: string;
  fullName: string;
  avatarUrl?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface SessionDetail extends SessionSummary {
  orderItemStatus?: string | null;
  transactionStatus?: string | null;
  meetingLink?: string | null;
  platform?: "ZOOM" | "GOOGLE_MEET" | "OTHER" | string | null;
  extraCharges?: number | null;
  discount?: number | null;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  notes?: string | null;
  adminNotes?: string | null;
  materials?: SessionMaterial[];
  paymentRecords?: SessionPaymentRecord[];
  upcomingReminders?: SessionReminder[];
  attachments?: SessionAttachment[];
}

export interface SessionMaterial {
  id: string;
  title: string;
  url: string;
  uploadedAt: string;
  uploadedBy: string;
}

export interface SessionPaymentRecord {
  id: string;
  type: "STUDENT_PAYMENT" | "TUTOR_PAYOUT" | "REFUND";
  amount: number;
  status: PaymentStatus;
  createdAt: string;
  reference?: string | null;
  note?: string | null;
}

export interface SessionTimelineEntry {
  id: string;
  createdAt: string;
  actorId?: string | null;
  actorName?: string | null;
  action: string;
  message?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface SessionAttachment {
  id: string;
  name?: string | null;
  url?: string | null;
  mimeType?: string | null;
}

export interface SessionReminder {
  id: string;
  channel: "EMAIL" | "SMS" | "APP";
  scheduledFor: string;
  status: "PENDING" | "SENT" | "FAILED";
}

export interface SessionMetrics {
  totalSessions: number;
  upcomingSessions: number;
  completedSessions: number;
  cancelledSessions: number;
  confirmedSessions?: number;
  unconfirmedSessions?: number;
  revenueThisWeek: number;
  revenueThisMonth: number;
  revenueThisQuarter: number;
  tutorPayoutPending: number;
}

export interface SessionSearchParams {
  query?: string;
  statuses?: SessionStatus[];
  status?: SessionStatus[]; // backward compat (old name)
  paymentStatuses?: PaymentStatus[];
  paymentStatus?: PaymentStatus[]; // backward compat (old name)
  tutorIds?: string[];
  studentIds?: string[];
  subject?: string;
  dateFrom?: string;
  dateTo?: string;
  from?: string; // backward compat
  to?: string; // backward compat
  page?: number;
  size?: number;
  sort?: string;
}

export interface SessionReschedulePayload {
  startsAt: string;
  durationMinutes: number;
  reason?: string | null;
  notifyParticipants?: boolean;
}

export interface SessionCancelPayload {
  reason: string;
  refund?: boolean;
  notes?: string | null;
}

export interface SessionRefundPayload {
  amount: number;
  reason: string;
  notes?: string | null;
}

export interface SessionNotifyPayload {
  channel: "EMAIL" | "SMS";
  message: string;
  sendToTutor?: boolean;
  sendToStudent?: boolean;
}

export interface SessionCreatePayload {
  subject: string;
  grade?: string | null;
  startsAt: string;
  durationMinutes: number;
  tutorId: string;
  studentId: string;
  lessonFee: number;
  platform?: string;
  note?: string | null;
}

export interface SessionStatusUpdatePayload {
  targetStatus: SessionStatus;
  reason?: string | null;
  notifyParties?: boolean;
  metadata?: Record<string, unknown>;
}
