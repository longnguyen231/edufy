"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FileDown, FileText, ShieldCheck, Clock3, Sparkles } from "lucide-react";

import Badge from "@/src/component/admin/ui/badge/Badge";
import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import {
  useContractDetail,
  useContractHistory,
  useContractTimeline,
  useContractVersions,
  useContractWorkflowActions,
} from "@/src/hook/admin/useContracts";
import ContractCreateModal from "@/src/component/admin/contracts/ContractCreateModal";
import adminContractService from "@/src/service/admin/contract";
import type {
  AdminContractDetail,
  AdminContractStatus,
  ContractHistoryEntry,
  ContractTimelineEntry,
  ContractVersionView,
} from "@/src/type/admin/contract";

type TabKey = "overview" | "versions" | "timeline" | "history";

const STATUS_META: Record<
  AdminContractStatus,
  { label: string; color: "primary" | "success" | "error" | "warning" | "info" }
> = {
  DRAFT: { label: "Bản nháp", color: "warning" },
  PENDING: { label: "Chờ duyệt", color: "info" },
  ACTIVE: { label: "Đang hiệu lực", color: "success" },
  REJECTED: { label: "Từ chối", color: "error" },
  SIGNED: { label: "Đã ký", color: "primary" },
  TERMINATED: { label: "Đã kết thúc", color: "error" },
  SUSPENDED: { label: "Tạm dừng", color: "warning" },
};

const formatCurrency = (value?: string | number | null) => {
  if (value === null || value === undefined) {
    return "—";
  }
  const numeric = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(numeric)) {
    return String(value);
  }
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(numeric);
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
};

const findInitialVersion = (versions: ContractVersionView[]) => {
  const locked = versions.find((item) => item.locked);
  if (locked) {
    return locked.id;
  }
  const [latest] = versions
    .slice()
    .sort((a, b) => (b.versionNo ?? 0) - (a.versionNo ?? 0));
  return latest?.id ?? null;
};

interface ContractDetailDrawerProps {
  contractId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const ContractDetailDrawer = ({ contractId, isOpen, onClose }: ContractDetailDrawerProps) => {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [submitMessage, setSubmitMessage] = useState("");
  const [approvalComment, setApprovalComment] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [reopenNote, setReopenNote] = useState("");
  const [isDownloadingDraft, setDownloadingDraft] = useState(false);
  const [isDownloadingSigned, setDownloadingSigned] = useState(false);
  const [isOpeningPreview, setOpeningPreview] = useState(false);
  const [isPreviewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [isEditModalOpen, setEditModalOpen] = useState(false);

  const contractDetailQuery = useContractDetail(contractId ?? undefined);
  const versionsQuery = useContractVersions(contractId ?? undefined);
  const timelineQuery = useContractTimeline(contractId ?? undefined);
  const historyQuery = useContractHistory(contractId ?? undefined);

  const detail = useMemo(() => contractDetailQuery.data ?? null, [contractDetailQuery.data]);
  const versions = useMemo(() => versionsQuery.data ?? [], [versionsQuery.data]);
  const timeline = useMemo(() => timelineQuery.data ?? [], [timelineQuery.data]);
  const history = useMemo(() => historyQuery.data ?? [], [historyQuery.data]);
  const isDraftStatus = useMemo(
    () => (detail?.status ?? "").toLowerCase() === "draft",
    [detail?.status],
  );

  const {
    submitMutation,
    approveMutation,
    rejectMutation,
    reopenMutation,
    lockVersionMutation,
    changeStatusMutation,
  } = useContractWorkflowActions(contractId ?? undefined);

  const allowedActions = useMemo(
    () => new Set(detail?.allowedActions ?? []),
    [detail?.allowedActions],
  );
  const can = (action: string) => allowedActions.has(action);

  const buildErrorMessage = async (error: unknown, fallback: string): Promise<string> => {
    const maybeAxios = error as {
      response?: { data?: unknown; status?: number; statusText?: string };
      message?: string;
    };

    const extractMessage = async (payload: unknown): Promise<string | null> => {
      if (!payload) return null;
      if (typeof (payload as any).message === "string") {
        return (payload as any).message as string;
      }
      if (payload instanceof ArrayBuffer) {
        try {
          const decoded = new TextDecoder("utf-8").decode(payload);
          const parsed = JSON.parse(decoded);
          if (parsed?.message) return parsed.message as string;
          // nếu không parse được, thử trả chuỗi gốc
          if (decoded?.trim()?.length) return decoded;
          return null;
        } catch {
          // không parse được JSON, trả chuỗi thô
          try {
            const decoded = new TextDecoder("utf-8").decode(payload);
            if (decoded?.trim()?.length) return decoded;
          } catch {
            return null;
          }
          return null;
        }
      }
      if (payload instanceof Blob && typeof payload.text === "function") {
        try {
          const decoded = await payload.text();
          try {
            const parsed = JSON.parse(decoded);
            if (parsed?.message) return parsed.message as string;
          } catch {
            // ignore parse error
          }
          if (decoded.trim().length > 0) return decoded;
        } catch {
          return null;
        }
      }
      if (typeof payload === "string") {
        try {
          const parsed = JSON.parse(payload);
          if (parsed?.message) return parsed.message as string;
        } catch {
          if (payload.trim().length > 0) {
            return payload;
          }
        }
      }
      return null;
    };

    if (maybeAxios?.response) {
      const parsed = await extractMessage(maybeAxios.response.data);
      if (parsed) return parsed;
      // cố lấy thêm từ metadata.message nếu có
      const metaMsg = (maybeAxios.response.data as any)?.metadata?.message;
      if (typeof metaMsg === "string" && metaMsg.trim().length > 0) {
        return metaMsg;
      }
      const directMsg = (maybeAxios.response.data as any)?.message;
      if (typeof directMsg === "string" && directMsg.trim().length > 0) {
        return directMsg;
      }

      // fallback theo status nếu không trích được message
      if (maybeAxios.response.status === 404) {
        return maybeAxios.response.statusText
          ? `Lỗi 404: ${maybeAxios.response.statusText}`
          : "Không tìm thấy dữ liệu cần thiết.";
      }
      if (maybeAxios.response.status === 409) {
        return maybeAxios.response.statusText
          ? `Lỗi 409: ${maybeAxios.response.statusText}`
          : "Hợp đồng không ở trạng thái cho phép thao tác này.";
      }
      if (maybeAxios.response.status && maybeAxios.response.statusText) {
        return `Lỗi ${maybeAxios.response.status}: ${maybeAxios.response.statusText}`;
      }
    }

    if (error instanceof Error && error.message) {
      const normalized = error.message.toLowerCase();
      if (normalized.includes("not found")) {
        return "Không tìm thấy file PDF cho hợp đồng này.";
      }
      return error.message;
    }
    return fallback;
  };

  useEffect(() => {
    if (!isOpen) {
      setActiveTab("overview");
      setSelectedVersionId(null);
      setSubmitMessage("");
      setApprovalComment("");
      setRejectionReason("");
      setReopenNote("");
      return;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      if (selectedVersionId !== null) {
        setSelectedVersionId(null);
      }
      return;
    }

    if (versions.length === 0) {
      if (selectedVersionId !== null) {
        setSelectedVersionId(null);
      }
      return;
    }

    const nextDefaultId = findInitialVersion(versions);
    const currentIds = new Set(versions.map((version) => version.id));

    if (selectedVersionId && currentIds.has(selectedVersionId)) {
      return;
    }

    if (nextDefaultId && nextDefaultId !== selectedVersionId) {
      setSelectedVersionId(nextDefaultId);
    } else if (!selectedVersionId && !nextDefaultId) {
      setSelectedVersionId(null);
    }
  }, [isOpen, selectedVersionId, versions]);

  const statusMeta = detail ? STATUS_META[detail.status] : null;
  const attachments = detail?.attachmentIds ?? [];
  const tags = detail?.tagIds ?? [];

  const handleSubmit = async () => {
    if (!selectedVersionId) {
      toast.warning("Vui lòng chọn phiên bản trước khi gửi duyệt.");
      return;
    }
    await submitMutation
      .mutateAsync({
        versionId: selectedVersionId,
        message: submitMessage.trim() || undefined,
      })
      .catch(() => undefined);
  };

  const handleApprove = async () => {
    await approveMutation
      .mutateAsync({ comment: approvalComment.trim() || undefined })
      .catch(() => undefined);
    setApprovalComment("");
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast.warning("Vui lòng nhập lý do từ chối.");
      return;
    }
    await rejectMutation.mutateAsync({ reason: rejectionReason.trim() }).catch(() => undefined);
    setRejectionReason("");
  };

  const handleReopen = async () => {
    await reopenMutation.mutateAsync({ note: reopenNote.trim() || undefined }).catch(() => undefined);
    setReopenNote("");
  };

  const handleSuspend = async () => {
    await changeStatusMutation
      .mutateAsync({ status: "SUSPENDED", reason: "Tạm dừng theo yêu cầu admin" })
      .catch(() => undefined);
  };

  const handleActivate = async () => {
    await changeStatusMutation.mutateAsync({ status: "ACTIVE" }).catch(() => undefined);
  };

  const handleTerminate = async () => {
    await changeStatusMutation
      .mutateAsync({ status: "TERMINATED", reason: "Kết thúc sớm" })
      .catch(() => undefined);
  };

  const handleLockVersion = async (versionId: string) => {
    await lockVersionMutation.mutateAsync(versionId).catch(() => undefined);
  };

  const openBlobInNewTab = (buffer: ArrayBuffer, mime: string, filename: string) => {
    const blob = new Blob([buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const handleDownloadDraft = async () => {
    if (!contractId) {
      return;
    }
    try {
      setDownloadingDraft(true);
      const data = await adminContractService.downloadDraftPdf(contractId);
      openBlobInNewTab(data, "application/pdf", `contract-draft-${contractId}.pdf`);
      toast.success("Đã mở bản nháp PDF trong tab mới.");
    } catch (error) {
      const message = await buildErrorMessage(error, "Không thể tải bản nháp.");
      toast.error(message);
    } finally {
      setDownloadingDraft(false);
    }
  };

  const handleDownloadSigned = async () => {
    if (!contractId) {
      return;
    }
    try {
      setDownloadingSigned(true);
      const data = await adminContractService.downloadSignedPdf(contractId);
      openBlobInNewTab(data, "application/pdf", `contract-signed-${contractId}.pdf`);
      toast.success("Đã mở hợp đồng đã ký trong tab mới.");
    } catch (error) {
      const message = await buildErrorMessage(error, "Không tìm thấy hợp đồng đã ký.");
      toast.error(message);
    } finally {
      setDownloadingSigned(false);
    }
  };

  const handlePreviewHtml = async () => {
    if (!contractId) {
      return;
    }
    try {
      setOpeningPreview(true);
      const html = await adminContractService.getPreviewHtml(contractId);
      setPreviewContent(html);
      setPreviewModalOpen(true);
    } catch (error) {
      const message = await buildErrorMessage(error, "Không thể tải preview.");
      toast.error(message);
    } finally {
      setOpeningPreview(false);
    }
  };

  const tabOptions: { id: TabKey; label: string }[] = useMemo(
    () => [
      { id: "overview", label: "Tổng quan" },
      { id: "versions", label: `Phiên bản (${versions.length})` },
      { id: "timeline", label: `Lịch sử (${timeline.length})` },
      { id: "history", label: `Snapshot (${history.length})` },
    ],
    [history.length, timeline.length, versions.length],
  );

  const renderMainContent = () => {
    if (contractDetailQuery.isLoading) {
      return <p className="text-sm text-slate-500">Đang tải thông tin hợp đồng...</p>;
    }
    if (contractDetailQuery.isError) {
      return <p className="text-sm text-error-500">Không thể tải dữ liệu hợp đồng.</p>;
    }

    if (!detail) {
      return <p className="text-sm text-slate-500">Không có dữ liệu hợp đồng.</p>;
    }

    switch (activeTab) {
      case "versions":
        return renderVersions(
          versions,
          selectedVersionId,
          setSelectedVersionId,
          handleLockVersion,
          lockVersionMutation,
          can("lockVersion"),
        );
      case "history":
        if (historyQuery.isLoading) {
          return <p className="text-sm text-slate-500">Đang tải snapshot thay đổi...</p>;
        }
        if (historyQuery.isError) {
          return <p className="text-sm text-error-500">Không thể tải lịch sử thay đổi.</p>;
        }
        return renderHistory(history);
      case "timeline":
        return renderTimeline(timeline);
      case "overview":
      default:
        return renderOverview(detail, tags, attachments);
    }
  };

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto flex h-full max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900"
    >
      <div className="border-b border-gray-100 bg-gradient-to-r from-orange-50 via-white to-amber-50 px-6 py-6 pr-16 dark:border-white/10 dark:from-white/[0.03] dark:via-white/[0.02] dark:to-white/[0.01] sm:px-10 sm:pr-24">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-orange-600 shadow-sm dark:bg-white/10 dark:text-orange-200">
              Chi tiết hợp đồng
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-orange-500" />
              {detail?.title ?? "—"}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              {statusMeta && (
                <Badge variant="light" color={statusMeta.color}>
                  {statusMeta.label}
                </Badge>
              )}
              {detail?.tutorWantRenew && (
                <Badge variant="solid" color="warning">
                  Gia sư muốn tái ký miễn phí
                </Badge>
              )}
              {detail?.expiringSoon && (
                <Badge variant="solid" color="warning">
                  Sắp hết hạn
                </Badge>
              )}
              {detail?.hasSignedPdf && (
                <Badge variant="solid" color="primary">
                  Đã có bản ký
                </Badge>
              )}
              <span className="rounded-full bg-white/70 px-3 py-1 font-medium shadow-sm ring-1 ring-orange-100 dark:bg-white/5">
                Mã: {detail?.code ?? "—"}
              </span>
              <span className="rounded-full bg-white/70 px-3 py-1 font-medium shadow-sm ring-1 ring-orange-100 dark:bg-white/5">
                Đối tác: {detail?.counterpartyId ?? "—"}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <HeaderStat
                icon={<ShieldCheck className="h-4 w-4 text-emerald-600" />}
                label="Trạng thái"
                value={statusMeta?.label ?? "—"}
              />
              <HeaderStat
                icon={<FileText className="h-4 w-4 text-sky-600" />}
                label="Giá trị"
                value={formatCurrency(detail?.contractRate)}
              />
              <HeaderStat
                icon={<Clock3 className="h-4 w-4 text-amber-600" />}
                label="Hiệu lực"
                value={`${formatDate(detail?.effectiveDate)} → ${formatDate(detail?.expiresAt)}`}
              />
            </div>

            {detail?.tutorWantRenew && (
              <div className="mt-2 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 shadow-sm ring-1 ring-amber-100 dark:border-amber-400/40 dark:bg-amber-500/10 dark:text-amber-50 dark:ring-amber-400/30">
                <Sparkles className="mt-0.5 h-5 w-5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Gia sư đã gửi yêu cầu gia hạn miễn phí</p>
                  <p className="text-sm text-amber-800/90 dark:text-amber-100">
                    Ưu tiên kiểm tra điều kiện và tạo bản renew để giữ phiên dạy không bị gián đoạn.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 lg:mr-6">
            {can("edit") && (
              <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)} disabled={!contractId}>
                Chỉnh sửa
              </Button>
            )}
            {can("suspend") && (
              <Button variant="outline" size="sm" onClick={handleSuspend} disabled={changeStatusMutation.isPending}>
                {changeStatusMutation.isPending ? "Đang tạm dừng..." : "Tạm dừng"}
              </Button>
            )}
            {can("activate") && (
              <Button variant="outline" size="sm" onClick={handleActivate} disabled={changeStatusMutation.isPending}>
                {changeStatusMutation.isPending ? "Đang kích hoạt..." : "Kích hoạt"}
              </Button>
            )}
            {can("terminate") && (
              <Button variant="outline" size="sm" onClick={handleTerminate} disabled={changeStatusMutation.isPending}>
                {changeStatusMutation.isPending ? "Đang kết thúc..." : "Kết thúc sớm"}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handlePreviewHtml} disabled={isOpeningPreview}>
              {isOpeningPreview ? "Đang mở preview..." : "Xem preview"}
            </Button>
            {isDraftStatus && (
              <Button variant="outline" size="sm" onClick={handleDownloadDraft} disabled={isDownloadingDraft} startIcon={<FileDown className="h-4 w-4" />}>
                {isDownloadingDraft ? "Đang tải nháp..." : "PDF nháp"}
              </Button>
            )}
            {detail?.hasSignedPdf && (
              <Button variant="outline" size="sm" onClick={handleDownloadSigned} disabled={isDownloadingSigned} startIcon={<FileDown className="h-4 w-4" />}>
                {isDownloadingSigned ? "Đang tải ký..." : "Tải PDF đã ký"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10 sm:py-8">
        <div className="grid gap-8 lg:grid-cols-[2fr,1fr]">
          <section>
            <div className="flex flex-wrap gap-2">
              {tabOptions.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                    activeTab === tab.id
                      ? "border-brand-500 bg-brand-50 text-brand-600 shadow-sm dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-100"
                      : "border-gray-200 text-slate-500 hover:border-brand-300 hover:text-brand-500 dark:border-white/10 dark:text-slate-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02] sm:p-6">
              {renderMainContent()}
            </div>
          </section>

          <section className="space-y-6">
            <WorkflowActions
              detail={detail}
              submitMessage={submitMessage}
              onSubmitMessageChange={setSubmitMessage}
              onSubmit={handleSubmit}
              submitting={submitMutation.isPending}
              approvalComment={approvalComment}
              onApprovalCommentChange={setApprovalComment}
              onApprove={handleApprove}
              approving={approveMutation.isPending}
              rejectionReason={rejectionReason}
              onRejectionReasonChange={setRejectionReason}
              onReject={handleReject}
              rejecting={rejectMutation.isPending}
              reopenNote={reopenNote}
              onReopenNoteChange={setReopenNote}
              onReopen={handleReopen}
              reopening={reopenMutation.isPending}
              hasLockedVersion={versions.some((version) => version.locked)}
              selectedVersionId={selectedVersionId}
            />
          </section>
        </div>
      </div>

      <div className="border-t border-gray-100 bg-gray-50 px-6 py-4 text-right dark:border-white/10 dark:bg-white/[0.02] sm:px-10">
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
      </div>

      <ContractCreateModal
        isOpen={isEditModalOpen}
        onClose={() => setEditModalOpen(false)}
        mode="edit"
        baseContractId={contractId}
        onCompleted={() => setEditModalOpen(false)}
      />
    </Modal>

    {isPreviewModalOpen && (
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => {
          setPreviewModalOpen(false);
          setPreviewContent(null);
        }}
        className="mx-auto flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 pr-16 dark:border-white/10 sm:px-8 sm:pr-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-500">Xem trước hợp đồng</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">Hiển thị trong trang do trình duyệt chặn pop-up.</p>
          </div>
          {/* <Button variant="outline" onClick={() => setPreviewModalOpen(false)}>
            Đóng
          </Button> */}
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div
            className="prose prose-sm max-w-none rounded-2xl border border-gray-100 bg-gray-50 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: previewContent ?? "<p>Không có nội dung.</p>" }}
          />
        </div>
      </Modal>
    )}
    </>
  );
};

const HeaderStat = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 shadow-sm ring-1 ring-orange-100 dark:bg-white/5 dark:ring-white/10">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-700 dark:bg-white/10">
      {icon}
    </div>
    <div className="space-y-0.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{value}</p>
    </div>
  </div>
);

const renderOverview = (detail: AdminContractDetail, tags: string[], attachments: string[]) => {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-2">
        <OverviewField label="Trạng thái" value={STATUS_META[detail.status].label} />
        <OverviewField label="Giá trị hợp đồng" value={formatCurrency(detail.contractRate)} />
        <OverviewField label="Điều khoản thanh toán" value={detail.paymentTerm ?? "—"} />
        <OverviewField label="Tài khoản thanh toán" value={detail.paymentAccount ?? "—"} />
        <OverviewField label="Ngày bắt đầu" value={formatDate(detail.startDate)} />
        <OverviewField label="Ngày kết thúc" value={formatDate(detail.endDate)} />
        <OverviewField label="Ngày hiệu lực" value={formatDate(detail.effectiveDate)} />
        <OverviewField label="Ngày hết hạn" value={formatDate(detail.expiresAt)} />
        <OverviewField label="Sắp hết hạn" value={detail.expiringSoon ? "Có" : "Không"} />
        <OverviewField label="Có thể tái ký" value={detail.renewable ? "Có" : "Không"} />
        <OverviewField
          label="Gia sư muốn tái ký miễn phí"
          value={detail.tutorWantRenew ? "Có" : "Không"}
        />
        <OverviewField label="Phiên bản đã khóa" value={detail.hasLockedVersion ? "Có" : "Chưa"} />
        <OverviewField label="Đã có bản ký" value={detail.hasSignedPdf ? "Có" : "Chưa"} />
        <OverviewField label="Ngày gửi duyệt" value={formatDate(detail.submittedAt)} />
        <OverviewField label="Ngày phê duyệt" value={formatDate(detail.approvedAt)} />
        <OverviewField label="Lý do từ chối" value={detail.rejectedReason ?? "—"} />
      </div>

      <div className="rounded-2xl border border-dashed border-orange-200 bg-gradient-to-r from-orange-50/80 to-white p-4 shadow-sm dark:border-white/10 dark:from-white/5 dark:to-white/5">
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Ghi chú admin</p>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {detail.adminNotes?.trim() ? detail.adminNotes : "Chưa có ghi chú."}
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 p-4 shadow-sm dark:border-white/10">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Tag</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {tags.length === 0 ? (
              <span className="text-sm text-slate-500 dark:text-slate-300">Chưa gắn tag.</span>
            ) : (
              tags.map((tag) => (
                <Badge key={tag} variant="light" color="info">
                  {tag}
                </Badge>
              ))
            )}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-100 p-4 shadow-sm dark:border-white/10">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Đính kèm</p>
          <div className="mt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
            {attachments.length === 0 ? (
              <span>Không có tệp đính kèm.</span>
            ) : (
              attachments.map((attachment) => (
                <p key={attachment} className="truncate">{attachment}</p>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const renderVersions = (
  versions: ContractVersionView[],
  selectedVersionId: string | null,
  onSelect: (versionId: string) => void,
  onLock: (versionId: string) => Promise<void>,
  lockVersionMutation: ReturnType<typeof useContractWorkflowActions>["lockVersionMutation"],
  canLockVersion: boolean,
) => {
  if (versions.length === 0) {
    if (lockVersionMutation.isPending) {
      return <p className="text-sm text-slate-500">Đang xử lý phiên bản...</p>;
    }
    return <p className="text-sm text-slate-500">Chưa có phiên bản hợp đồng nào.</p>;
  }

  const sorted = versions.slice().sort((a, b) => (b.versionNo ?? 0) - (a.versionNo ?? 0));
  const lockingVersionId = lockVersionMutation.variables as string | undefined;
  // Nếu đã có phiên bản có PDF đã ký, chỉ hiển thị các phiên bản có contentPdfUrl để tránh nhầm với nháp
  const hasSigned = sorted.some((v) => Boolean(v.contentPdfUrl));
  const displayVersions = hasSigned ? sorted.filter((v) => Boolean(v.contentPdfUrl)) : sorted;

  return (
    <div className="space-y-4">
      {displayVersions.map((version) => {
        const isSelected = selectedVersionId === version.id;
        const isLocking = lockVersionMutation.isPending && lockingVersionId === version.id;

        return (
          <div
            key={version.id}
            className={`rounded-2xl border p-4 transition dark:border-white/10 ${
              version.locked
                ? "border-success-100 bg-success-50/60 dark:bg-success-500/10"
                : "border-gray-100 bg-white shadow-sm dark:bg-white/[0.02]"
            }`}
          >
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-semibold text-slate-800 dark:text-white">
                    Phiên bản #{version.versionNo ?? "—"}
                  </p>
                  {isSelected && (
                    <Badge variant="solid" color="primary" size="sm">
                      Đang chọn
                    </Badge>
                  )}
                  {version.locked && (
                    <Badge variant="solid" color="success" size="sm">
                      Đã khóa
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-300">
                  Cập nhật lúc {formatDate(version.createdAt)}
                  {version.locked && ` · Khóa bởi ${version.lockedBy ?? "—"}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => onSelect(version.id)}>
                    Chọn phiên bản
                  </Button>
                  {version.contentPdfUrl ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(version.contentPdfUrl as string, "_blank", "noopener,noreferrer")}
                    >
                      PDF đã ký
                    </Button>
                  ) : null}
                </div>
                {!version.locked && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onLock(version.id)}
                    disabled={isLocking || !canLockVersion}
                  >
                    {isLocking ? "Đang khóa..." : "Khóa phiên bản"}
                  </Button>
                )}
              </div>
            </div>
            <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-dashed border-gray-200 bg-gray-50 p-3 text-sm text-slate-600 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-300">
              <div
                className="prose prose-sm max-w-none dark:prose-invert"
                dangerouslySetInnerHTML={{
                  __html:
                    version.contentHtml && version.contentHtml.trim().length > 0
                      ? version.contentHtml
                      : "<p>Chưa có nội dung HTML cho phiên bản này.</p>",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const renderTimeline = (entries: ContractTimelineEntry[]) => {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">Chưa có hoạt động nào cho hợp đồng.</p>;
  }
  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <div key={entry.id} className="relative rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
          <div className="absolute left-0 top-6 h-full w-px -translate-x-6 bg-gradient-to-b from-orange-200 to-transparent" aria-hidden />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-50 text-orange-600 ring-1 ring-orange-100 dark:bg-white/10 dark:text-orange-200 dark:ring-white/10">
                <Clock3 className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-white">{entry.action}</p>
                <p className="text-xs text-slate-500 dark:text-slate-300">
                  {entry.actorRole ?? "—"} · {entry.actorId ?? "Không rõ"}
                </p>
              </div>
            </div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{formatDate(entry.createdAt)}</p>
          </div>
          <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:bg-white/5 dark:text-slate-200">
            {entry.message ?? "—"}
          </p>
        </div>
      ))}
    </div>
  );
};

const renderHistory = (entries: ContractHistoryEntry[]) => {
  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">Chưa có snapshot thay đổi nào.</p>;
  }

  const renderChanges = (changes: Record<string, { from: unknown; to: unknown }>) => {
    const keys = Object.keys(changes || {});
    if (keys.length === 0) {
      return <p className="text-xs text-slate-500">Thay đổi đầu tiên hoặc không có khác biệt.</p>;
    }
    return (
      <dl className="mt-2 space-y-2">
        {keys.map((key) => {
          const change = changes[key];
          return (
            <div key={key} className="rounded-lg border border-dashed border-gray-200 p-2 text-xs dark:border-white/10">
              <dt className="font-semibold text-slate-700 dark:text-slate-200">{key}</dt>
              <dd className="mt-1 grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-300">
                <span className="truncate">Trước: {String(change.from ?? "—")}</span>
                <span className="truncate">Sau: {String(change.to ?? "—")}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    );
  };

  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <div
          key={entry.id}
          className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm ring-1 ring-orange-50 dark:border-white/10 dark:bg-white/[0.02]"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800 dark:text-white">
                {entry.actionType ?? "Cập nhật"} · {entry.status ?? "—"}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-300">
                Bởi {entry.createdBy ?? "—"}
              </p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-300">{formatDate(entry.createdAt)}</p>
          </div>
          <div className="mt-3 rounded-xl border border-dashed border-orange-200 bg-orange-50/50 p-3 text-sm text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200">
            {renderChanges(entry.changes)}
          </div>
        </div>
      ))}
    </div>
  );
};

const OverviewField = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm ring-1 ring-orange-50 dark:border-white/10 dark:bg-white/[0.02]">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{value}</p>
  </div>
);

interface WorkflowActionsProps {
  detail: AdminContractDetail | null;
  submitMessage: string;
  onSubmitMessageChange: (value: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  approvalComment: string;
  onApprovalCommentChange: (value: string) => void;
  onApprove: () => void;
  approving: boolean;
  rejectionReason: string;
  onRejectionReasonChange: (value: string) => void;
  onReject: () => void;
  rejecting: boolean;
  reopenNote: string;
  onReopenNoteChange: (value: string) => void;
  onReopen: () => void;
  reopening: boolean;
  hasLockedVersion: boolean;
  selectedVersionId: string | null;
}

const WorkflowActions = ({
  detail,
  submitMessage,
  onSubmitMessageChange,
  onSubmit,
  submitting,
  approvalComment,
  onApprovalCommentChange,
  onApprove,
  approving,
  rejectionReason,
  onRejectionReasonChange,
  onReject,
  rejecting,
  reopenNote,
  onReopenNoteChange,
  onReopen,
  reopening,
  hasLockedVersion,
  selectedVersionId,
}: WorkflowActionsProps) => {
  if (!detail) {
    return (
      <div className="rounded-2xl border border-gray-100 p-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-300">
        Không có thông tin workflow.
      </div>
    );
  }

  const allowed = new Set(detail.allowedActions ?? []);
  const can = (action: string) => allowed.has(action);

  return (
    <div className="space-y-4 rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-white/10 dark:bg-white/[0.02]">
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-100">Thao tác workflow</p>

      {can("submit") && (
        <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm dark:bg-white/[0.02]">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Gửi duyệt</p>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Phiên bản được chọn: {selectedVersionId ?? "Chưa chọn"}. Hãy khóa phiên bản trước khi gửi.
          </p>
          {!hasLockedVersion && (
            <p className="text-xs text-warning-500">Chưa có phiên bản nào được khóa.</p>
          )}
          <textarea
            value={submitMessage}
            onChange={(event) => onSubmitMessageChange(event.target.value)}
            rows={3}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
            placeholder="Ghi chú gửi người phê duyệt (tùy chọn)"
          />
          <Button variant="primary" onClick={onSubmit} disabled={submitting || !hasLockedVersion}>
            {submitting ? "Đang gửi duyệt..." : "Gửi duyệt"}
          </Button>
        </div>
      )}

      {(can("approve") || can("reject")) && (
        <div className="space-y-4">
          {can("approve") && (
            <div className="space-y-2 rounded-xl bg-white p-4 shadow-sm dark:bg-white/[0.02]">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Phê duyệt</p>
              <textarea
                value={approvalComment}
                onChange={(event) => onApprovalCommentChange(event.target.value)}
                rows={3}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                placeholder="Ghi chú cho người tạo (tùy chọn)"
              />
              <Button variant="primary" onClick={onApprove} disabled={approving}>
                {approving ? "Đang phê duyệt..." : "Phê duyệt"}
              </Button>
            </div>
          )}
          {can("reject") && (
            <div className="space-y-2 rounded-xl bg-white p-4 shadow-sm dark:bg-white/[0.02]">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Từ chối</p>
              <textarea
                value={rejectionReason}
                onChange={(event) => onRejectionReasonChange(event.target.value)}
                rows={3}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                placeholder="Lý do từ chối bắt buộc"
              />
              <Button
                variant="outline"
                onClick={onReject}
                disabled={rejecting}
                className="border-error-400 text-error-600 hover:border-error-500 hover:text-error-700"
              >
                {rejecting ? "Đang từ chối..." : "Từ chối"}
              </Button>
            </div>
          )}
        </div>
      )}

      {can("reopen") && (
        <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm dark:bg-white/[0.02]">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Mở lại</p>
          <textarea
            value={reopenNote}
            onChange={(event) => onReopenNoteChange(event.target.value)}
            rows={3}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
            placeholder="Ghi chú cho người tạo (tùy chọn)"
          />
          <Button variant="outline" onClick={onReopen} disabled={reopening}>
            {reopening ? "Đang mở lại..." : "Mở lại bản nháp"}
          </Button>
        </div>
      )}

      {detail.status === "ACTIVE" && (
        <p className="rounded-xl bg-white p-4 text-sm text-slate-600 shadow-sm dark:bg-white/[0.02] dark:text-slate-300">
          Hợp đồng đã được phê duyệt. Tiếp tục quy trình ký kết để hoàn tất.
        </p>
      )}

      {(detail.status === "SIGNED" || detail.hasSignedPdf) && (
        <p className="rounded-xl bg-white p-4 text-sm text-slate-600 shadow-sm dark:bg-white/[0.02] dark:text-slate-300">
          Hợp đồng đã được ký thành công. Có thể tải lại bản đã ký ở phần đầu.
        </p>
      )}
    </div>
  );
};

export default ContractDetailDrawer;
