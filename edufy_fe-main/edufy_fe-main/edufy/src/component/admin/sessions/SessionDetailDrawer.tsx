"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import Badge from "@/src/component/admin/ui/badge/Badge";
import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import SessionCancelModal from "@/src/component/admin/sessions/SessionCancelModal";
import SessionNotifyModal from "@/src/component/admin/sessions/SessionNotifyModal";
import SessionRescheduleModal from "@/src/component/admin/sessions/SessionRescheduleModal";
import { useSessionDetail, useSessionMutations, useSessionTimeline } from "@/src/hook/admin/useSessions";
import { useAdminOrderDetail, useAdminOrderTransactions } from "@/src/hook/admin/useOrders";
import type { AdminOrderDetail } from "@/src/type/admin/order";
import type { AdminTransactionSummary } from "@/src/type/admin/transaction";
import type {
  SessionDetail,
  SessionStatus,
  SessionTimelineEntry,
} from "@/src/type/admin/session";
import { getSessionStatusBadgeClass, getSessionStatusLabel } from "@/src/constant/session";

const PAYMENT_LABEL: Record<string, string> = {
  PENDING: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  REFUND_PENDING: "Đang hoàn",
  PARTIALLY_REFUND_PENDING: "Hoàn một phần (chờ)",
  PARTIALLY_REFUNDED: "Đã hoàn một phần",
  REFUNDED: "Đã hoàn",
  CANCELLED: "Đã hủy",
  FAILED: "Thất bại",
};

interface SessionDetailDrawerProps {
  sessionId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const SessionDetailDrawer = ({ sessionId, isOpen, onClose }: SessionDetailDrawerProps) => {
  const { data: detail, isLoading: detailLoading, isError: detailError } = useSessionDetail(sessionId ?? undefined);
  const { data: timeline = [], isLoading: timelineLoading } = useSessionTimeline(sessionId ?? undefined);
  const { rescheduleMutation, cancelMutation, refundMutation, completeMutation, notifyMutation, changeStatusMutation } =
    useSessionMutations(sessionId ?? undefined);
  const sessionOrderId = detail?.orderId?.trim() ? detail.orderId : undefined;
  const { data: relatedOrder, isLoading: orderDetailLoading } = useAdminOrderDetail(sessionOrderId);
  const { data: relatedOrderTransactions = [], isLoading: orderTransactionsLoading } =
    useAdminOrderTransactions(sessionOrderId);
  const isOrderLoading = orderDetailLoading || orderTransactionsLoading;

  const [activeTab, setActiveTab] = useState<"overview" | "timeline" | "payments" | "materials" | "notes">("overview");
  const [isRescheduleOpen, setRescheduleOpen] = useState(false);
  const [isCancelOpen, setCancelOpen] = useState(false);
  const [isRefundModalVisible, setRefundModalVisible] = useState(false);
  const [isNotifyOpen, setNotifyOpen] = useState(false);
  const [isAttachmentViewerOpen, setAttachmentViewerOpen] = useState(false);
  const [activeAttachmentIndex, setActiveAttachmentIndex] = useState(0);

  const STATUS_OPTIONS: SessionStatus[] = [
    "PENDING",
    "CONFIRMED",
    "HOLDING",
    "COMPLETED",
    "CANCELLED_BY_STUDENT",
    "CANCELLED_BY_TUTOR",
    "CANCELLED",
  ];

  const [targetStatus, setTargetStatus] = useState<SessionStatus | undefined>(undefined);
  const [statusReason, setStatusReason] = useState("");
  const [notifyParties, setNotifyParties] = useState(true);

  useEffect(() => {
    setTargetStatus(detail?.status ?? undefined);
  }, [detail?.status]);

  const formatDateTime = (value?: string | null) => {
    if (!value) return "—";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return "—";
    return new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(parsed);
  };

  const formatCurrency = (value?: number | null) => {
    if (value === undefined || value === null) return "—";
    return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
  };

  const totalPayable = useMemo(() => {
    if (!detail) return 0;
    return (
      (detail.lessonFee ?? 0) +
      (detail.extraCharges ?? 0) -
      (detail.discount ?? 0)
    );
  }, [detail]);

  const handleComplete = async () => {
    if (!sessionId) return;
    await completeMutation.mutateAsync(sessionId);
  };

  const handleReschedule = async (payload: Parameters<typeof rescheduleMutation.mutateAsync>[0]) => {
    await rescheduleMutation.mutateAsync(payload);
    setRescheduleOpen(false);
  };

  const handleCancel = async (payload: Parameters<typeof cancelMutation.mutateAsync>[0]) => {
    await cancelMutation.mutateAsync(payload);
    setCancelOpen(false);
  };

  const handleRefund = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sessionId) return;
    const form = event.currentTarget;
    const amount = Number((form.elements.namedItem("refund-amount") as HTMLInputElement).value);
    const reason = (form.elements.namedItem("refund-reason") as HTMLInputElement).value;
    const note = (form.elements.namedItem("refund-note") as HTMLTextAreaElement).value;
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error("Số tiền hoàn không hợp lệ.");
      return;
    }
    await refundMutation.mutateAsync({
      amount,
      reason,
      notes: note.trim() || undefined,
    });
    setRefundModalVisible(false);
  };

  const handleNotify = async (payload: Parameters<typeof notifyMutation.mutateAsync>[0]) => {
    if (!payload.sendToTutor && !payload.sendToStudent) {
      toast.warning("Vui lòng chọn ít nhất một người nhận.");
      return;
    }
    await notifyMutation.mutateAsync(payload);
    setNotifyOpen(false);
  };

  const handleChangeStatus = async () => {
    if (!sessionId || !targetStatus) return;
    await changeStatusMutation.mutateAsync({
      targetStatus,
      reason: statusReason.trim() || undefined,
      notifyParties,
    });
  };

  const attachments = detail?.attachments ?? [];

  useEffect(() => {
    if (!attachments.length) {
      setAttachmentViewerOpen(false);
      setActiveAttachmentIndex(0);
      return;
    }

    setActiveAttachmentIndex((prev) => {
      if (prev < attachments.length) {
        return prev;
      }
      return Math.max(0, attachments.length - 1);
    });
  }, [attachments.length]);

  const handleOpenAttachmentViewer = (index: number) => {
    if (!attachments.length) {
      return;
    }
    const safeIndex = Math.min(Math.max(index, 0), attachments.length - 1);
    setActiveAttachmentIndex(safeIndex);
    setAttachmentViewerOpen(true);
  };

  const handleCloseAttachmentViewer = () => {
    setAttachmentViewerOpen(false);
  };

  const handleNextAttachment = () => {
    if (!attachments.length) {
      return;
    }
    setActiveAttachmentIndex((prev) => (prev + 1) % attachments.length);
  };

  const handlePreviousAttachment = () => {
    if (!attachments.length) {
      return;
    }
    setActiveAttachmentIndex((prev) => (prev - 1 + attachments.length) % attachments.length);
  };

  if (!isOpen || !sessionId) {
    return null;
  }


  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton
      className="mx-auto flex h-full max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-xl dark:bg-gray-900"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4 dark:border-white/10">
        <div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
            {detail?.subjectName ?? detail?.name ?? "Chi tiết buổi học"}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-slate-300">
            <span>Mã: {detail?.id ?? "—"}</span>
            {detail && (
              <>
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getSessionStatusBadgeClass(
                    detail.status,
                  )}`}
                >
                  {getSessionStatusLabel(detail.status)}
                </span>
                <Badge variant="light" color="info">
                  {detail.paymentStatus ? PAYMENT_LABEL[detail.paymentStatus] ?? "N/A" : "N/A"}
                </Badge>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {detailLoading ? (
          <p className="text-sm text-slate-500">Đang tải thông tin buổi học...</p>
        ) : detailError ? (
          <p className="text-sm text-error-500">Không thể tải dữ liệu buổi học.</p>
        ) : detail ? (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {(["overview", "timeline", "payments", "materials", "notes"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${activeTab === tab
                    ? "border-brand-500 bg-brand-50 text-brand-600 shadow-sm dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-200"
                    : "border-gray-200 text-slate-500 hover:border-brand-300 hover:text-brand-500 dark:border-white/10 dark:text-slate-300"
                    }`}
                >
                  {tab === "overview" && "Tổng quan"}
                  {tab === "timeline" && `Lịch sử (${timeline.length})`}
                  {tab === "payments" && `Thanh toán (${detail.paymentRecords?.length ?? 0})`}
                  {tab === "materials" && `Tài liệu (${detail.materials?.length ?? 0})`}
                  {/* {tab === "notes" && "Ghi chú"} */}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <OverviewSection detail={detail} totalPayable={totalPayable} formatCurrency={formatCurrency} formatDateTime={formatDateTime} />
            )}

            {activeTab === "timeline" && (
              <TimelineSection timeline={timeline} loading={timelineLoading} formatDateTime={formatDateTime} />
            )}

            {activeTab === "payments" && (
              <PaymentsSection
                detail={detail}
                formatCurrency={formatCurrency}
                formatDateTime={formatDateTime}
                order={relatedOrder}
                transactions={relatedOrderTransactions}
                orderLoading={isOrderLoading}
              />
            )}

            {activeTab === "materials" && <MaterialsSection detail={detail} />}

            {/* {activeTab === "notes" && <NotesSection detail={detail} />} */}
            {activeTab === "overview" && attachments.length > 0 && (
              <AttachmentsSection attachments={attachments} onPreview={handleOpenAttachmentViewer} />
            )}
          </div>
        ) : null}
      </div>

      <div className="space-y-3 border-t border-gray-100 bg-gray-50 px-6 py-4 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex flex-wrap items-center gap-2">
          {attachments.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => handleOpenAttachmentViewer(0)}>
              Bằng chứng ({attachments.length})
            </Button>
          )}
          {/* <Button variant="outline" size="sm" onClick={() => setNotifyOpen(true)}>
            Gửi thông báo
          </Button>
          <Button variant="outline" size="sm" onClick={() => setRescheduleOpen(true)}>
            Đổi lịch
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-error-400 text-error-600 hover:border-error-500 hover:text-error-700"
            onClick={() => setCancelOpen(true)}
          >
            Hủy buổi học
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRefundModalVisible(true)}
            className="border-warning-400 text-warning-600 hover:border-warning-500 hover:text-warning-700"
          >
            Hoàn tiền
          </Button> */}
          <Button variant="primary" size="sm" onClick={handleComplete} disabled={completeMutation.isPending}>
            {completeMutation.isPending ? "Đang cập nhật..." : "Đánh dấu hoàn thành"}
          </Button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
          <p className="text-sm font-semibold text-slate-800 dark:text-white">Cập nhật trạng thái</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-sm text-slate-700 dark:text-slate-200">
              <span className="font-medium">Trạng thái mới</span>
              <select
                value={targetStatus ?? ""}
                onChange={(event) => setTargetStatus(event.target.value as SessionStatus)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              >
                <option value="">Chọn trạng thái</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {getSessionStatusLabel(status)}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm text-slate-700 dark:text-slate-200">
              <span className="font-medium">Lý do (tùy chọn)</span>
              <input
                value={statusReason}
                onChange={(event) => setStatusReason(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                placeholder="Ví dụ: Học viên đề nghị đổi giờ"
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={notifyParties}
                onChange={(event) => setNotifyParties(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-500 focus:ring-brand-200"
              />
              Gửi thông báo cho các bên
            </label>
            <Button
              size="sm"
              onClick={handleChangeStatus}
              disabled={!targetStatus || changeStatusMutation.isPending}
            >
              {changeStatusMutation.isPending ? "Đang lưu..." : "Cập nhật trạng thái"}
            </Button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-gray-300 hover:text-slate-700 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
          >
            Đóng
          </button>
        </div>
      </div>

      <SessionRescheduleModal
        isOpen={isRescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        onSubmit={async (payload) => {
          await handleReschedule(payload);
        }}
        defaultStartsAt={detail?.scheduledAt ?? undefined}
        defaultDuration={detail?.durationMinutes ?? 60}
        isSubmitting={rescheduleMutation.isPending}
      />

      <SessionCancelModal
        isOpen={isCancelOpen}
        onClose={() => setCancelOpen(false)}
        onSubmit={handleCancel}
        isSubmitting={cancelMutation.isPending}
      />

      <SessionNotifyModal
        isOpen={isNotifyOpen}
        onClose={() => setNotifyOpen(false)}
        onSubmit={handleNotify}
        isSubmitting={notifyMutation.isPending}
      />

      <RefundModal
        isOpen={isRefundModalVisible}
        onClose={() => setRefundModalVisible(false)}
        onSubmit={handleRefund}
        isSubmitting={refundMutation.isPending}
        suggestedAmount={detail?.lessonFee ?? 0}
      />

      {isAttachmentViewerOpen && attachments.length > 0 ? (
        <Modal
          isOpen={isAttachmentViewerOpen}
          onClose={handleCloseAttachmentViewer}
          showCloseButton
          className="mx-auto flex w-full max-w-4xl flex-col rounded-3xl bg-white p-6 shadow-2xl"
          overlayClassName="fixed inset-0 z-[120] bg-transparent"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Bằng chứng</p>
              <h3 className="text-lg font-semibold text-slate-900">
                Tài liệu {activeAttachmentIndex + 1}/{attachments.length}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCloseAttachmentViewer}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-700 cursor-pointer"
              aria-label="Đóng xem bằng chứng"
            >
              ×
            </button>
          </div>
          <div className="relative mt-4 h-[60vh] w-full overflow-hidden rounded-2xl bg-slate-100">
            {attachments[activeAttachmentIndex]?.url ? (
              <img
                src={attachments[activeAttachmentIndex].url!}
                alt={attachments[activeAttachmentIndex].name || `Bằng chứng ${activeAttachmentIndex + 1}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <p className="flex h-full items-center justify-center text-sm text-slate-500">
                Không thể hiển thị tài liệu này.
              </p>
            )}

            {attachments.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handlePreviousAttachment();
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-slate-700 shadow-lg transition hover:bg-white cursor-pointer"
                  aria-label="Xem tài liệu trước"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleNextAttachment();
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-slate-700 shadow-lg transition hover:bg-white cursor-pointer"
                  aria-label="Xem tài liệu tiếp theo"
                >
                  ›
                </button>
              </>
            ) : null}
          </div>
          {attachments[activeAttachmentIndex]?.url ? (
            <a
              href={attachments[activeAttachmentIndex].url!}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              Mở trong tab mới
            </a>
          ) : null}
        </Modal>
      ) : null}
    </Modal>
  );
};
const InfoCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
    <h3 className="text-sm font-semibold text-slate-700 dark:text-white">{title}</h3>
    <div className="mt-3 space-y-2">{children}</div>
  </div>
);


const OverviewSection = ({
  detail,
  totalPayable,
  formatCurrency,
  formatDateTime,
}: {
  detail: SessionDetail;
  totalPayable: number;
  formatCurrency: (value?: number | null) => string;
  formatDateTime: (value?: string | null) => string;
}) => (
  <div className="grid gap-4 lg:grid-cols-2">
    {/*
      Thông tin lịch học và chi phí: các giá trị đã được normalize ở service; fallback "—" để tránh undefined.
    */}
    <InfoCard title="Lịch học">
      <InfoRow label="Thời gian" value={formatDateTime(detail.scheduledAt)} />
      <InfoRow label="Thời lượng" value={`${detail.durationMinutes} phút`} />
      <InfoRow label="Nền tảng" value={detail.platform ?? "—"} />
      <InfoRow label="Link buổi học" value={detail.meetingLink ?? "Chưa có"} copyable />
    </InfoCard>
    <InfoCard title="Chi phí">
      <InfoRow label="Phí học viên" value={formatCurrency(detail.lessonFee)} />
      <InfoRow label="Chi trả gia sư" value={formatCurrency(detail.tutorFee)} />
      <InfoRow label="Phí nền tảng" value={formatCurrency(detail.platformFee)} />
      {detail.extraCharges ? (
        <InfoRow label="Phụ phí" value={formatCurrency(detail.extraCharges)} />
      ) : null}
      {detail.discount ? (
        <InfoRow label="Giảm trừ" value={`- ${formatCurrency(detail.discount)}`} />
      ) : null}
      <InfoRow label="Tổng thanh toán" value={formatCurrency(totalPayable)} emphasis />
    </InfoCard>
    <InfoCard title="Gia sư">
      <InfoRow label="Họ tên" value={detail.tutor?.fullName ?? "—"} />
      <InfoRow label="Email" value={detail.tutor?.email ?? "—"} />
      <InfoRow label="Số điện thoại" value={detail.tutor?.phone ?? "—"} />
    </InfoCard>
    <InfoCard title="Học viên">
      <InfoRow label="Họ tên" value={detail.student?.fullName ?? "—"} />
      <InfoRow label="Email" value={detail.student?.email ?? "—"} />
      <InfoRow label="Số điện thoại" value={detail.student?.phone ?? "—"} />
    </InfoCard>
  </div>
);

const TimelineSection = ({
  timeline,
  loading,
  formatDateTime,
}: {
  timeline: SessionTimelineEntry[];
  loading: boolean;
  formatDateTime: (value?: string | null) => string;
}) => {
  if (loading) {
    return <p className="text-sm text-slate-500">Đang tải lịch sử...</p>;
  }
  if (timeline.length === 0) {
    return <p className="text-sm text-slate-500">Chưa có hoạt động nào.</p>;
  }
  return (
    <div className="space-y-4">
      {timeline.map((entry) => (
        <div
          key={entry.id}
          className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-white">{entry.action}</p>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                {entry.actorName ?? entry.actorId ?? "Hệ thống"}
              </p>
            </div>
            <span className="text-xs text-slate-400">{formatDateTime(entry.createdAt)}</span>
          </div>
          {entry.message && (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-200">{entry.message}</p>
          )}
        </div>
      ))}
    </div>
  );
};

const AttachmentsSection = ({
  attachments,
  onPreview,
}: {
  attachments: Array<{
    id: string;
    name?: string | null;
    url?: string | null;
    mimeType?: string | null;
  }>;
  onPreview?: (index: number) => void;
}) => {
  if (!attachments.length) {
    return null;
  }
  return (
    <InfoCard title="Bằng chứng hoàn thành">
      <ul className="space-y-2">
        {attachments.map((att, index) => (
          <li
            key={att.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2 text-sm shadow-sm dark:border-white/10 dark:bg-white/[0.02]"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-slate-800 dark:text-white">{att.name || att.url || att.id}</p>
              <p className="text-xs text-slate-500 dark:text-slate-300">{att.mimeType ?? "Định dạng không xác định"}</p>
            </div>
            {att.url ? (
              <button
                type="button"
                onClick={() => onPreview?.(index)}
                className="shrink-0 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-primary transition hover:border-primary hover:bg-primary/5 cursor-pointer"
              >
                Xem tại đây
              </button>
            ) : (
              <span className="text-xs text-slate-400">Không có URL</span>
            )}
          </li>
        ))}
      </ul>
    </InfoCard>
  );
};

const PaymentsSection = ({
  detail,
  formatCurrency,
  formatDateTime,
  order,
  transactions,
  orderLoading,
}: {
  detail: SessionDetail;
  formatCurrency: (value?: number | null) => string;
  formatDateTime: (value?: string | null) => string;
  order?: AdminOrderDetail;
  transactions: AdminTransactionSummary[];
  orderLoading: boolean;
}) => {
  return (
    <div className="space-y-4">
      {orderLoading ? (
        <p className="text-sm text-slate-500">Đang đồng bộ thông tin đơn hàng ...</p>
      ) : order ? (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-white">Đơn hàng #{order.id}</p>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                Học viên: {order.studentName} · Tổng tiền: {formatCurrency(order.totalAmount)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="light" color="primary">
                {order.status}
              </Badge>
              {order.paymentStatus && (
                <Badge variant="light" color="success">
                  {order.paymentStatus}
                </Badge>
              )}
            </div>
          </div>
          {order.orderItems?.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wide text-slate-400">
                    <th className="px-3 py-2">Buổi học</th>
                    <th className="px-3 py-2">Thời gian</th>
                    <th className="px-3 py-2 text-right">Giá</th>
                    <th className="px-3 py-2">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {order.orderItems.map((item) => (
                    <tr key={item.id} className="border-t border-gray-100 text-slate-600 dark:border-white/5">
                      <td className="px-3 py-2 font-medium text-slate-800 dark:text-white">{item.sessionName}</td>
                      <td className="px-3 py-2 text-sm">
                        {item.sessionDate} · {item.sessionStartHour} - {item.sessionEndHour}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold text-slate-800 dark:text-white">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="px-3 py-2 text-sm text-slate-500">{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}

      {transactions.length > 0 ? (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-slate-700 dark:text-white">Giao dịch liên quan</h4>
          <div className="grid gap-3">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm dark:border-white/10 dark:bg-white/[0.02]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-white">{tx.transactionCode}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-300">{formatCurrency(tx.amount)}</p>
                  </div>
                  <Badge variant="light" color="info">
                    {tx.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
                  Hết hạn: {formatDateTime(tx.expiresAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {detail.paymentRecords && detail.paymentRecords.length > 0 ? (
        detail.paymentRecords.map((record) => (
          <div
            key={record.id}
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-700 dark:text-white">
                  {formatCurrency(record.amount)}
                </p>
                <p className="text-xs uppercase tracking-wide text-slate-400">
                  {record.type === "STUDENT_PAYMENT"
                    ? "Thanh toán học viên"
                    : record.type === "TUTOR_PAYOUT"
                      ? "Chi trả gia sư"
                      : "Hoàn tiền"}
                </p>
              </div>
              <Badge variant="light" color="info">
                {record.status}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-300">
              {formatDateTime(record.createdAt)} · Mã tham chiếu: {record.reference ?? "—"}
            </p>
            {record.note && (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-200">{record.note}</p>
            )}
          </div>
        ))
      ) : (
        <p className="text-sm text-slate-500">Chưa có giao dịch nào.</p>
      )}
    </div>
  );
};

const MaterialsSection = ({ detail }: { detail: SessionDetail }) => {
  if (!detail.materials || detail.materials.length === 0) {
    return <p className="text-sm text-slate-500">Chưa có tài liệu nào được đính kèm.</p>;
  }
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {detail.materials.map((material) => (
        <a
          key={material.id}
          href={material.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-brand-300 hover:text-brand-600 dark:border-white/10 dark:bg-white/[0.02]"
        >
          <p className="text-sm font-medium text-slate-700 dark:text-white">{material.title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-300">
            Tải lên: {new Date(material.uploadedAt).toLocaleString("vi-VN")}
          </p>
        </a>
      ))}
    </div>
  );
};

const NotesSection = ({ detail }: { detail: SessionDetail }) => (
  <div className="grid gap-4 md:grid-cols-2">
    <InfoCard title="Ghi chú hệ thống">
      <p className="text-sm text-slate-600 dark:text-slate-200">
        {detail.notes?.trim() ? detail.notes : "Không có ghi chú."}
      </p>
    </InfoCard>
    <InfoCard title="Ghi chú admin">
      <p className="text-sm text-slate-600 dark:text-slate-200">
        {detail.adminNotes?.trim() ? detail.adminNotes : "Không có ghi chú nội bộ."}
      </p>
    </InfoCard>
  </div>
);
const InfoRow = ({
  label,
  value,
  copyable,
  emphasis,
}: {
  label: string;
  value: string;
  copyable?: boolean;
  emphasis?: boolean;
}) => {
  const handleCopy = () => {
    if (!copyable || !value || value === "—") return;
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      toast.error("Trình duyệt không hỗ trợ sao chép tự động.");
      return;
    }
    navigator.clipboard.writeText(value).then(() => {
      toast.success("Đã sao chép vào clipboard.");
    });
  };
  return (
    <div className="flex items-start justify-between gap-3 text-sm text-slate-600 dark:text-slate-200">
      <span className="text-xs uppercase tracking-wide text-slate-400">{label}</span>
      <span
        className={`max-w-xs text-right ${emphasis ? "font-semibold text-brand-500 dark:text-brand-300" : ""}`}
      >
        {value}
      </span>
      {copyable && value !== "—" && (
        <button
          type="button"
          onClick={handleCopy}
          className="text-xs font-medium text-brand-500 hover:text-brand-600"
        >
          Sao chép
        </button>
      )}
    </div>
  );
};

const RefundModal = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  suggestedAmount,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  isSubmitting?: boolean;
  suggestedAmount: number;
}) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    className="mx-auto w-full max-w-lg rounded-3xl bg-white shadow-xl dark:bg-gray-900"
    overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
  >
    <form onSubmit={onSubmit} className="space-y-6 p-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Hoàn tiền</h2>
        <p className="text-sm text-slate-500 dark:text-slate-300">
          Tạo yêu cầu hoàn tiền tới học viên. Hệ thống sẽ ghi nhận vào lịch sử thanh toán.
        </p>
      </div>
      <div className="space-y-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-600">Số tiền *</label>
          <input
            name="refund-amount"
            type="number"
            min={0}
            step={1000}
            defaultValue={suggestedAmount}
            className="h-12 rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-600">Lý do *</label>
          <input
            name="refund-reason"
            className="h-12 rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
            placeholder="Ví dụ: Gia sư hủy buổi, hoàn 100%"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-600">Ghi chú nội bộ</label>
          <textarea
            name="refund-note"
            rows={3}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
          />
        </div>
      </div>
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-gray-300 hover:text-slate-700 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
          disabled={isSubmitting}
        >
          Đóng
        </button>
        <Button variant="primary" disabled={isSubmitting}>
          {isSubmitting ? "Đang xử lý..." : "Tạo hoàn tiền"}
        </Button>
      </div>
    </form>
  </Modal>
);

export default SessionDetailDrawer;
