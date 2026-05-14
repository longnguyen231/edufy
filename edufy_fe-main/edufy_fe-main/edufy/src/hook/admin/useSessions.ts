import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import sessionAdminService from "@/src/service/admin/session";
import type {
  PageResponse,
  SessionCancelPayload,
  SessionCreatePayload,
  SessionDetail,
  SessionMetrics,
  SessionNotifyPayload,
  SessionRefundPayload,
  SessionReschedulePayload,
  SessionSearchParams,
  SessionSummary,
  SessionTimelineEntry,
  SessionStatus,
} from "@/src/type/admin/session";

const SESSION_LIST_KEY = "admin-sessions";
const SESSION_DETAIL_KEY = "admin-session-detail";
const SESSION_TIMELINE_KEY = "admin-session-timeline";
const SESSION_METRICS_KEY = "admin-session-metrics";

export const useSessionList = (params: SessionSearchParams) => {
  return useQuery<PageResponse<SessionSummary>>({
    queryKey: [SESSION_LIST_KEY, params],
    queryFn: () => sessionAdminService.searchSessions(params),
    placeholderData: keepPreviousData,
  });
};

export const useSessionDetail = (sessionId?: string) => {
  return useQuery<SessionDetail>({
    queryKey: [SESSION_DETAIL_KEY, sessionId],
    queryFn: () => sessionAdminService.getSession(sessionId!),
    enabled: Boolean(sessionId),
  });
};

export const useSessionTimeline = (sessionId?: string) => {
  return useQuery<SessionTimelineEntry[]>({
    queryKey: [SESSION_TIMELINE_KEY, sessionId],
    queryFn: () => sessionAdminService.getSessionTimeline(sessionId!),
    enabled: Boolean(sessionId),
  });
};

export const useSessionMetrics = () => {
  return useQuery<SessionMetrics>({
    queryKey: [SESSION_METRICS_KEY],
    queryFn: () => sessionAdminService.getSessionMetrics(),
  });
};

const invalidateSessionQueries = async (
  queryClient: ReturnType<typeof useQueryClient>,
  sessionId?: string,
) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: [SESSION_LIST_KEY] }),
    queryClient.invalidateQueries({ queryKey: [SESSION_DETAIL_KEY, sessionId] }),
    queryClient.invalidateQueries({ queryKey: [SESSION_TIMELINE_KEY, sessionId] }),
    queryClient.invalidateQueries({ queryKey: [SESSION_METRICS_KEY] }),
  ]);
};

export const useSessionMutations = (sessionId?: string) => {
  const queryClient = useQueryClient();

  const ensureSession = () => {
    if (!sessionId) {
      throw new Error("Không xác định được phiên học.");
    }
  };

  const rescheduleMutation = useMutation({
    mutationFn: (payload: SessionReschedulePayload) => {
      ensureSession();
      return sessionAdminService.rescheduleSession(sessionId!, payload);
    },
    onSuccess: async () => {
      await invalidateSessionQueries(queryClient, sessionId);
      toast.success("Đã cập nhật lịch học.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể đổi lịch học.";
      toast.error(message);
    },
  });

  const completeMutation = useMutation({
    mutationFn: (note?: string) => {
      ensureSession();
      return sessionAdminService.completeSession(sessionId!, note);
    },
    onSuccess: async () => {
      await invalidateSessionQueries(queryClient, sessionId);
      toast.success("Đã đánh dấu buổi học hoàn thành.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể hoàn tất buổi học.";
      toast.error(message);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (payload: SessionCancelPayload) => {
      ensureSession();
      return sessionAdminService.cancelSession(sessionId!, payload);
    },
    onSuccess: async () => {
      await invalidateSessionQueries(queryClient, sessionId);
      toast.success("Đã hủy buổi học.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể hủy buổi học.";
      toast.error(message);
    },
  });

  const refundMutation = useMutation({
    mutationFn: (payload: SessionRefundPayload) => {
      ensureSession();
      return sessionAdminService.refundSession(sessionId!, payload);
    },
    onSuccess: async () => {
      await invalidateSessionQueries(queryClient, sessionId);
      toast.success("Đã tạo yêu cầu hoàn tiền.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể hoàn tiền.";
      toast.error(message);
    },
  });

  const notifyMutation = useMutation({
    mutationFn: (payload: SessionNotifyPayload) => {
      ensureSession();
      return sessionAdminService.notifyParticipants(sessionId!, payload);
    },
    onSuccess: () => {
      toast.success("Đã gửi thông báo tới học viên/gia sư.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Gửi thông báo thất bại.";
      toast.error(message);
    },
  });

  const changeStatusMutation = useMutation({
    mutationFn: (payload: { targetStatus: SessionStatus; reason?: string; notifyParties?: boolean }) => {
      ensureSession();
      return sessionAdminService.updateStatus(sessionId!, payload);
    },
    onSuccess: async () => {
      await invalidateSessionQueries(queryClient, sessionId);
      toast.success("Đã cập nhật trạng thái buổi học.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật trạng thái.";
      toast.error(message);
    },
  });

  return {
    rescheduleMutation,
    completeMutation,
    cancelMutation,
    refundMutation,
    notifyMutation,
    changeStatusMutation,
  };
};
export const useCreateSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SessionCreatePayload) => sessionAdminService.createSession(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [SESSION_LIST_KEY] });
      await queryClient.invalidateQueries({ queryKey: [SESSION_METRICS_KEY] });
      toast.success("Đã tạo buổi học mới.");
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể tạo buổi học.";
      toast.error(message);
    },
  });
};

export const useExportSessions = (params: SessionSearchParams) => {
  return useMutation({
    mutationFn: () => sessionAdminService.exportSessions(params),
  });
};
