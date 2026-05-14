"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { Sparkles, ArrowDownToLine, Wallet, ShieldCheck, Clock3, User, CreditCard } from "lucide-react";

import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import { useAdminOrderDetail } from "@/src/hook/admin/useOrders";
import { useAdminTransactionDetail, useConfirmTransaction } from "@/src/hook/admin/useTransactions";
import type { AdminTransactionSummary, AdminTransactionStatus } from "@/src/type/admin/transaction";

const formatCurrency = (value?: number | null) => {
  if (value === undefined || value === null) return "—";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
};

interface TransactionDetailDrawerProps {
  transaction: AdminTransactionSummary | null;
  isOpen: boolean;
  onClose: () => void;
}

const TransactionDetailDrawer = ({ transaction, isOpen, onClose }: TransactionDetailDrawerProps) => {
  const transactionId = transaction?.id;
  const { data: detail, isLoading: detailLoading, isError: detailError } = useAdminTransactionDetail(transactionId);
  const confirmMutation = useConfirmTransaction(transactionId);
  const { data: orderDetail } = useAdminOrderDetail(transaction?.entityId);

  const canConfirm = useMemo(() => {
    const status = detail?.status ?? transaction?.status;
    return status === "PENDING" || status === "PROCESSING";
  }, [detail?.status, transaction?.status]);

  const statusMeta = useMemo(() => {
    const status = (detail?.status ?? transaction?.status) as AdminTransactionStatus | undefined;
    switch (status) {
      case "SUCCESS":
        return { label: "Thành công", tone: "from-emerald-50 to-white text-emerald-700 ring-emerald-100" };
      case "PENDING":
        return { label: "Đang chờ", tone: "from-amber-50 to-white text-amber-700 ring-amber-100" };
      case "PROCESSING":
        return { label: "Đang xử lý", tone: "from-sky-50 to-white text-sky-700 ring-sky-100" };
      case "FAILED":
        return { label: "Thất bại", tone: "from-rose-50 to-white text-rose-700 ring-rose-100" };
      case "CANCELLED":
        return { label: "Đã hủy", tone: "from-slate-50 to-white text-slate-700 ring-slate-200" };
      case "EXPIRED":
        return { label: "Hết hạn", tone: "from-zinc-50 to-white text-zinc-700 ring-zinc-200" };
      default:
        return null;
    }
  }, [detail?.status, transaction?.status]);

  if (!isOpen || !transaction) {
    return null;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton
      className="mx-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/40 backdrop-blur-md"
    >
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-400 opacity-90" />
        <div className="relative flex flex-col gap-2 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em]">
              <Sparkles className="h-4 w-4" />
              Giao dịch
            </div>
            <h2 className="text-2xl font-bold leading-tight">#{transaction.transactionCode}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1">
                <Wallet className="h-4 w-4" />
                {formatCurrency(detail?.amount ?? transaction.amount)}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1">
                <Clock3 className="h-4 w-4" />
                {formatDateTime(detail?.createdDate ?? transaction.createdDate)}
              </span>
            </div>
          </div>
          {statusMeta && (
            <div className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r ${statusMeta.tone} px-3 py-1 text-xs font-semibold shadow-sm ring-1 whitespace-nowrap`}>
              <ShieldCheck className="h-4 w-4" />
              <span className="pr-1">{statusMeta.label}</span>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4 px-6 py-5 text-sm text-slate-600 dark:text-slate-200">
        {detailLoading ? (
          <p className="text-sm text-slate-500">Đang tải chi tiết giao dịch...</p>
        ) : detailError ? (
          <p className="text-sm text-error-500">Không thể tải chi tiết giao dịch.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow label="Số tiền" value={formatCurrency(detail?.amount ?? transaction.amount)} icon={<Wallet className="h-4 w-4 text-orange-500" />} />
              <InfoRow label="Order ID" value={transaction.entityId ?? "—"} icon={<ArrowDownToLine className="h-4 w-4 text-slate-500" />} />
              <InfoRow label="Trạng thái" value={statusMeta?.label ?? detail?.status ?? transaction.status} icon={<ShieldCheck className="h-4 w-4 text-emerald-500" />} />
              <InfoRow label="Ngày tạo" value={formatDateTime(detail?.createdDate ?? transaction.createdDate)} icon={<Clock3 className="h-4 w-4 text-slate-500" />} />
              <InfoRow label="Hết hạn" value={formatDateTime(detail?.expiresAt ?? transaction.expiresAt)} icon={<Clock3 className="h-4 w-4 text-slate-500" />} />
              <InfoRow label="Ghi chú" value={detail?.note ?? "—"} icon={<Sparkles className="h-4 w-4 text-slate-500" />} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <ParticipantCard
                title="Người chuyển"
                participant={
                  detail?.payer ?? {
                    name: orderDetail?.studentName,
                    email: undefined,
                    phone: undefined,
                    accountNumber: undefined,
                  }
                }
              />
              <ParticipantCard
                title="Người thụ hưởng"
                participant={
                  detail?.beneficiary ?? {
                    name: "Edufy Admin",
                    email: undefined,
                    phone: undefined,
                    accountNumber: undefined,
                  }
                }
              />
            </div>
          </>
        )}

        {/* {orderDetail && (
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm ring-1 ring-slate-100 dark:border-white/10 dark:bg-white/[0.02]">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-white">Đơn liên quan</h3>
            <div className="mt-2 space-y-1">
              <InfoRow label="Mã đơn" value={`#${orderDetail.id}`} />
              <InfoRow label="Học viên" value={orderDetail.studentName} />
              <InfoRow label="Trạng thái" value={orderDetail.status} />
              <InfoRow label="Thanh toán" value={orderDetail.paymentStatus ?? "—"} />
              <InfoRow label="Tổng tiền" value={formatCurrency(orderDetail.totalAmount)} />
            </div>
          </div>
        )} */}
      </div>

      <div className="border-t border-gray-100 px-6 py-4 text-right dark:border-white/10">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          {canConfirm && (
            <Button
              variant="primary"
              size="sm"
              disabled={confirmMutation.isPending}
              onClick={async () => {
                try {
                  await confirmMutation.mutateAsync();
                  toast.success("Đã xác nhận đã nhận tiền.");
                } catch (err) {
                  const msg = err instanceof Error ? err.message : "Xác nhận thất bại.";
                  toast.error(msg);
                }
              }}
            >
              {confirmMutation.isPending ? "Đang xác nhận..." : "Xác nhận đã nhận tiền"}
            </Button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-gray-300 hover:text-slate-700 dark:border-white/10 dark:text-slate-300 dark:hover:border-white/20 dark:hover:text-white"
          >
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
};

const InfoRow = ({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-200">
    <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400">
      {icon}
      {label}
    </div>
    <span className="font-semibold text-slate-900 dark:text-white">{value}</span>
  </div>
);

const ParticipantCard = ({
  title,
  participant,
}: {
  title: string;
  participant: { name?: string | null; email?: string | null; phone?: string | null; accountNumber?: string | null } | null | undefined;
}) => (
  <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm ring-1 ring-slate-100 dark:border-white/10 dark:bg-white/[0.02]">
    <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-white">
      <User className="h-4 w-4 text-orange-500" />
      {title}
    </h4>
    <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Họ tên:</span>
        <span className="font-semibold text-slate-800 dark:text-white">{participant?.name ?? "—"}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Email:</span>
        <span className="font-semibold text-slate-800 dark:text-white">{participant?.email ?? "—"}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Điện thoại:</span>
        <span className="font-semibold text-slate-800 dark:text-white">{participant?.phone ?? "—"}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-slate-400">Tài khoản:</span>
        <span className="font-semibold text-slate-800 dark:text-white">{participant?.accountNumber ?? "—"}</span>
      </div>
    </div>
  </div>
);

export default TransactionDetailDrawer;
