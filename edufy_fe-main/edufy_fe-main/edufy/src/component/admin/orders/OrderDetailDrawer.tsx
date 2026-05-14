"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import Badge from "@/src/component/admin/ui/badge/Badge";
import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import TransactionDetailDrawer from "@/src/component/admin/transactions/TransactionDetailDrawer";
import { useAdminOrderDetail, useAdminOrderTransactions, useReconcileOrder } from "@/src/hook/admin/useOrders";
import type { AdminOrderDetail } from "@/src/type/admin/order";
import type { AdminTransactionSummary } from "@/src/type/admin/transaction";
import { Sparkles, Wallet, Clock3, User, Receipt, Eye } from "lucide-react";

interface OrderDetailDrawerProps {
  orderId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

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

const OrderDetailDrawer = ({ orderId, isOpen, onClose }: OrderDetailDrawerProps) => {
  const {
    data: order,
    isLoading: detailLoading,
    isError: detailError,
  } = useAdminOrderDetail(orderId ?? undefined);
  const { data: transactions = [], isLoading: txLoading } = useAdminOrderTransactions(orderId ?? undefined);
  const [selectedTx, setSelectedTx] = useState<AdminTransactionSummary | null>(null);
  const [isTxDrawerOpen, setTxDrawerOpen] = useState(false);
  const reconcileMutation = useReconcileOrder();

  const refunds = order?.refunds ?? [];

  const canReconcile = useMemo(() => Boolean(order && order.status && order.status !== "PAID"), [order]);

  const handleReconcile = async () => {
    if (!order?.id) return;
    try {
      await reconcileMutation.mutateAsync({
        orderId: order.id,
        payload: {
          action: "RECONCILE",
          memo: "Manual reconcile from admin dashboard",
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Không thể đối soát đơn hàng. Vui lòng thử lại.";
      toast.error(message);
    }
  };

  if (!isOpen || !orderId) {
    return null;
  }

  const InfoCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-white">{title}</h3>
      <div className="mt-2 space-y-1">{children}</div>
    </div>
  );

  const InfoRow = ({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) => (
    <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-200">
      <span className="text-xs uppercase tracking-wide text-slate-400">{label}</span>
      <span className={emphasis ? "font-semibold" : "font-medium"}>{value}</span>
    </div>
  );

  return (
    <>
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
              Đơn hàng #{order?.id ?? orderId}
            </h2>
            {order && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-300">
                <span>Học viên: {order.studentName}</span>
                <Badge variant="light" color="primary">
                  {order.status}
                </Badge>
                {order.paymentStatus && (
                  <Badge variant="light" color="success">
                    {order.paymentStatus}
                  </Badge>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canReconcile && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleReconcile}
                disabled={reconcileMutation.isPending}
              >
                {reconcileMutation.isPending ? "Đang đối soát..." : "Đối soát đơn"}
              </Button>
            )}
            {/* <Button variant="outline" size="sm" onClick={onClose}>
              Đóng
            </Button> */}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {detailLoading ? (
            <p className="text-sm text-slate-500">Đang tải thông tin đơn hàng...</p>
          ) : detailError ? (
            <p className="text-sm text-error-500">Không thể tải dữ liệu.</p>
          ) : order ? (
            <div className="space-y-5">
              <section className="grid gap-4 md:grid-cols-2">
                <InfoCard title="Tổng quan">
                  <InfoRow label="Học viên" value={order.studentName} />
                  <InfoRow label="Mã học viên" value={order.studentId} />
                  <InfoRow label="Trạng thái" value={order.status} />
                  <InfoRow label="Thanh toán" value={order.paymentStatus ?? "—"} />
                  <InfoRow label="Ngày tạo" value={formatDateTime(order.createdDate)} />
                  <InfoRow label="Cập nhật" value={formatDateTime(order.lastModifiedDate)} />
                </InfoCard>
                <InfoCard title="Số liệu">
                  <InfoRow label="Tổng tiền" value={formatCurrency(order.totalAmount)} emphasis />
                  <InfoRow label="Số buổi" value={`${order.sessionCount ?? 0}`} />
                </InfoCard>
              </section>

              {order.sessions?.length ? (
                <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-white">Các buổi học</h3>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead>
                        <tr className="text-xs uppercase tracking-wide text-slate-400">
                          <th className="px-3 py-2">Tên buổi</th>
                          <th className="px-3 py-2">Thời gian</th>
                          <th className="px-3 py-2 text-right">Giá</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.sessions.map((session) => (
                          <tr key={session.id} className="border-t border-gray-100 dark:border-white/5">
                            <td className="px-3 py-2 text-slate-700 dark:text-white">{session.name}</td>
                            <td className="px-3 py-2 text-sm text-slate-500 dark:text-slate-300">
                              {session.date} · {session.startHour} - {session.endHour}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-800 dark:text-white">
                              {formatCurrency(session.price)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : null}

              {order.orderItems?.length ? (
                <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
                  <h3 className="text-sm font-semibold text-slate-700 dark:text-white">Order items</h3>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                      <thead>
                        <tr className="text-xs uppercase tracking-wide text-slate-400">
                          <th className="px-3 py-2">Buổi học</th>
                          <th className="px-3 py-2">Trạng thái</th>
                          <th className="px-3 py-2 text-right">Giá</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.orderItems.map((item) => (
                          <tr key={item.id} className="border-t border-gray-100 dark:border-white/5">
                            <td className="px-3 py-2">
                              <div className="flex flex-col">
                                <span className="font-medium text-slate-800 dark:text-white">{item.sessionName}</span>
                                <span className="text-xs text-slate-500 dark:text-slate-300">
                                  {item.sessionDate} · {item.sessionStartHour} - {item.sessionEndHour}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-sm text-slate-500">{item.status}</td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-800 dark:text-white">
                              {formatCurrency(item.price)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : null}

              <section className="grid gap-4 md:grid-cols-2">
                <InfoCard title="Giao dịch">
                  {txLoading ? (
                    <p className="text-sm text-slate-500">Đang tải...</p>
                  ) : transactions.length === 0 ? (
                    <p className="text-sm text-slate-500">Chưa ghi nhận giao dịch.</p>
                  ) : (
                    <div className="space-y-3">
                      {transactions.map((tx: AdminTransactionSummary) => (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => {
                            setSelectedTx(tx);
                            setTxDrawerOpen(true);
                          }}
                          className="w-full rounded-lg border border-gray-100 px-3 py-2 text-left text-sm transition hover:border-brand-300 dark:border-white/10 dark:hover:border-white/20"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-800 dark:text-white">{tx.transactionCode}</span>
                            <Badge variant="light" color="info">
                              {tx.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-300">
                            {formatCurrency(tx.amount)} · Hết hạn {formatDateTime(tx.expiresAt)}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </InfoCard>

                <InfoCard title="Hoàn tiền">
                  {refunds.length === 0 ? (
                    <p className="text-sm text-slate-500">Chưa có yêu cầu hoàn tiền.</p>
                  ) : (
                    <div className="space-y-2">
                      {refunds.map((refund) => (
                        <div key={refund.id} className="rounded-lg border border-gray-100 px-3 py-2 text-sm dark:border-white/10">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-800 dark:text-white">
                              {formatCurrency(refund.amount)}
                            </span>
                            <Badge variant="light" color="warning">
                              {refund.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-300">{refund.reason}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </InfoCard>
              </section>
            </div>
          ) : null}
        </div>
      </Modal>
      <TransactionDetailDrawer
        transaction={selectedTx}
        isOpen={isTxDrawerOpen}
        onClose={() => {
          setTxDrawerOpen(false);
          setSelectedTx(null);
        }}
      />
    </>
  );
};

export default OrderDetailDrawer;
