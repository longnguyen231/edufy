import { authenticatedApi } from "../api";
import { exportFile, buildTimestampedName } from "@/src/util/exportFile";
import type { BaseResponse } from "@/src/type/response";
import type {
  PageResponse,
  SessionCancelPayload,
  SessionDetail,
  SessionMetrics,
  SessionNotifyPayload,
  SessionRefundPayload,
  SessionReschedulePayload,
  SessionCreatePayload,
  SessionSearchParams,
  SessionSummary,
  SessionTimelineEntry,
  SessionStatus,
  PaymentStatus,
  SessionStatusUpdatePayload,
} from "@/src/type/admin/session";

const normalizeStatus = (status?: string | null): SessionStatus | undefined => {
  if (!status) return undefined;
  return status.trim().toUpperCase() as SessionStatus;
};

const mapLegacyPaymentStatus = (status?: string | null): PaymentStatus | undefined => {
  if (!status) return undefined;
  const normalized = status.trim().toUpperCase();
  switch (normalized) {
    case "PARTIAL":
      return "PARTIALLY_REFUND_PENDING";
    case "REFUNDING":
      return "REFUND_PENDING";
    default:
      return normalized as PaymentStatus;
  }
};

const buildSearchParams = (params: SessionSearchParams) => {
  const searchParams = new URLSearchParams();

  if (params.query) searchParams.set("keyword", params.query);
  if (params.subject) searchParams.set("subject", params.subject);
  const from = params.dateFrom ?? params.from;
  const to = params.dateTo ?? params.to;
  if (from) searchParams.set("dateFrom", from);
  if (to) searchParams.set("dateTo", to);
  if (params.sort) searchParams.set("sort", params.sort);
  if (params.page !== undefined) searchParams.set("page", String(params.page));
  if (params.size !== undefined) searchParams.set("size", String(params.size));

  const statuses = params.statuses ?? params.status;
  statuses?.forEach((status) => {
    const next = normalizeStatus(status);
    if (next) searchParams.append("statuses", next);
  });

  const paymentStatuses = params.paymentStatuses ?? params.paymentStatus;
  paymentStatuses?.forEach((status) => {
    const next = mapLegacyPaymentStatus(status);
    if (next) searchParams.append("paymentStatuses", next);
  });

  params.tutorIds?.forEach((id) => {
    const trimmed = id?.trim();
    if (trimmed) searchParams.append("tutorIds", trimmed);
  });
  params.studentIds?.forEach((id) => {
    const trimmed = id?.trim();
    if (trimmed) searchParams.append("studentIds", trimmed);
  });

  return searchParams;
};

const getDataOrThrow = <T>(response: BaseResponse<T>): T => {
  if (response.data == null) {
    throw new Error(response.message ?? "Không nhận được dữ liệu từ máy chủ");
  }
  return response.data;
};

const normalizeMetrics = (raw: SessionMetrics): SessionMetrics => {
  const toNumber = (value: unknown) => (typeof value === "number" ? value : Number(value ?? 0));
  return {
    totalSessions: toNumber(raw.totalSessions),
    upcomingSessions: toNumber(raw.upcomingSessions),
    completedSessions: toNumber(raw.completedSessions),
    cancelledSessions: toNumber(raw.cancelledSessions),
    tutorPayoutPending: toNumber(raw.tutorPayoutPending),
    revenueThisWeek: toNumber((raw as any).revenueThisWeek),
    revenueThisMonth: toNumber((raw as any).revenueThisMonth),
    revenueThisQuarter: toNumber((raw as any).revenueThisQuarter),
    confirmedSessions: toNumber((raw as any).confirmedSessions),
    unconfirmedSessions: toNumber((raw as any).unconfirmedSessions),
  };
};

const buildScheduledAt = (date?: string | null, startHour?: string | null) => {
  if (!date || !startHour) return null;
  try {
    return `${date}T${startHour.length === 5 ? `${startHour}:00` : startHour}`;
  } catch {
    return null;
  }
};

const calcDurationMinutes = (startHour?: string | null, endHour?: string | null) => {
  if (!startHour || !endHour) return null;
  const [sh, sm] = startHour.split(":").map(Number);
  const [eh, em] = endHour.split(":").map(Number);
  if ([sh, sm, eh, em].some((v) => Number.isNaN(v))) return null;
  return (eh * 60 + em) - (sh * 60 + sm);
};

const normalizeSessionSummary = (session: Partial<SessionSummary>): SessionSummary => {
  const status = normalizeStatus(session.status);
  const paymentStatus = mapLegacyPaymentStatus(session.paymentStatus);
  const scheduledAt = buildScheduledAt(session.date ?? null, session.startHour ?? null);
  const durationMinutes = calcDurationMinutes(session.startHour ?? null, session.endHour ?? null);
  const id = session.id ?? session.orderId ?? "";
  return {
    ...session,
    id,
    name: session.name ?? session.subjectName ?? "Buổi học",
    status,
    paymentStatus,
    scheduledAt,
    durationMinutes,
    lessonFee: session.price ?? null,
    tutorFee: session.tutorFee ?? null,
    platformFee: session.platformFee ?? null,
    tutor: session.tutor ?? (session.tutorId || session.tutorName
      ? { id: session.tutorId ?? "", fullName: session.tutorName ?? "" }
      : undefined),
    student: session.student ?? (session.studentId || session.studentName
      ? { id: session.studentId ?? "", fullName: session.studentName ?? "" }
      : undefined),
  };
};

const normalizePage = (res: PageResponse<SessionSummary> | undefined, fallbackPage?: number, fallbackSize?: number) => {
  const empty = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    page: fallbackPage ?? 0,
    size: fallbackSize ?? 0,
  };
  if (!res) return empty;
  return {
    ...res,
    content: (res.content ?? []).map((item) => normalizeSessionSummary(item)),
  };
};

const normalizeDetail = (detail: SessionDetail): SessionDetail => {
  return {
    ...detail,
    ...normalizeSessionSummary(detail),
  };
};

export const sessionAdminService = {
  async searchSessions(params: SessionSearchParams) {
    const searchParams = buildSearchParams(params);
    const res = await authenticatedApi.get<BaseResponse<PageResponse<SessionSummary>>>(
      `/v1/admin/sessions?${searchParams.toString()}`,
    );
    return normalizePage(res.data.data ?? undefined, params.page, params.size);
  },

  async getSession(sessionId: string) {
    const res = await authenticatedApi.get<BaseResponse<SessionDetail>>(
      `/v1/admin/sessions/${sessionId}`,
    );
    return normalizeDetail(getDataOrThrow(res.data));
  },

  async getSessionTimeline(sessionId: string) {
    const res = await authenticatedApi.get<BaseResponse<SessionTimelineEntry[]>>(
      `/v1/admin/sessions/${sessionId}/timeline`,
    );
    return res.data.data ?? [];
  },

  async getSessionMetrics() {
    const res = await authenticatedApi.get<BaseResponse<SessionMetrics>>(
      "/v1/admin/sessions/metrics",
    );
    const metrics = getDataOrThrow(res.data);
    return normalizeMetrics(metrics);
  },

  async rescheduleSession(sessionId: string, payload: SessionReschedulePayload) {
    const res = await authenticatedApi.post<BaseResponse<SessionDetail>>(
      `/v1/admin/sessions/${sessionId}/reschedule`,
      payload,
    );
    return normalizeDetail(getDataOrThrow(res.data));
  },

  async completeSession(sessionId: string, note?: string) {
    const res = await authenticatedApi.post<BaseResponse<SessionDetail>>(
      `/v1/admin/sessions/${sessionId}/complete`,
      { note },
    );
    return normalizeDetail(getDataOrThrow(res.data));
  },

  async cancelSession(sessionId: string, payload: SessionCancelPayload) {
    const res = await authenticatedApi.post<BaseResponse<SessionDetail>>(
      `/v1/admin/sessions/${sessionId}/cancel`,
      payload,
    );
    return normalizeDetail(getDataOrThrow(res.data));
  },

  async refundSession(sessionId: string, payload: SessionRefundPayload) {
    const res = await authenticatedApi.post<BaseResponse<SessionDetail>>(
      `/v1/admin/sessions/${sessionId}/refund`,
      payload,
    );
    return normalizeDetail(getDataOrThrow(res.data));
  },

  async notifyParticipants(sessionId: string, payload: SessionNotifyPayload) {
    await authenticatedApi.post<BaseResponse<null>>(
      `/v1/admin/sessions/${sessionId}/notify`,
      payload,
    );
  },

  async updateStatus(sessionId: string, payload: SessionStatusUpdatePayload) {
    const res = await authenticatedApi.patch<BaseResponse<null>>(
      `/v1/admin/sessions/${sessionId}/status`,
      payload,
    );
    return res.data;
  },

  async createSession(payload: SessionCreatePayload) {
    const res = await authenticatedApi.post<BaseResponse<SessionDetail>>("/v1/admin/sessions", payload);
    return normalizeDetail(getDataOrThrow(res.data));
  },

  async exportSessions(params: SessionSearchParams) {
    const searchParams = buildSearchParams(params);
    const filename = buildTimestampedName("sessions");
    await exportFile("/v1/admin/sessions/export", searchParams, filename);
  },
};

export default sessionAdminService;
