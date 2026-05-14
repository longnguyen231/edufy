"use client"

import { Modal } from "@/src/component/admin/ui/modal"
import Badge from "@/src/component/admin/ui/badge/Badge"
import type { AdminSubscriptionPlanDetail } from "@/src/type/admin/subscription-plan"

interface SubscriptionPlanDetailDrawerProps {
  isOpen: boolean
  onClose: () => void
  plan?: AdminSubscriptionPlanDetail | null
}

const formatCurrency = (value?: number | null) => {
  if (typeof value !== "number") return "—"
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value)
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

const SubscriptionPlanDetailDrawer = ({ isOpen, onClose, plan }: SubscriptionPlanDetailDrawerProps) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto w-full max-w-3xl rounded-3xl bg-white shadow-2xl"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <div className="space-y-6 p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{plan?.name ?? "Chi tiết gói đăng ký"}</h2>
            <p className="text-sm text-slate-500">Thông tin đầy đủ của gói subscription.</p>
          </div>
          <Badge variant="light" color={plan?.isDeleted ? "warning" : "success"}>
            {plan?.isDeleted ? "Đã ẩn" : "Đang hiển thị"}
          </Badge>
        </div>

        {!plan ? (
          <p className="text-sm text-slate-500">Đang tải chi tiết gói...</p>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <DetailItem label="Mã gói" value={plan.code} />
              <DetailItem label="Tên gói" value={plan.name} />
              <DetailItem label="Thời hạn" value={`${plan.durationMonths} tháng`} />
              <DetailItem label="Buổi tối đa/tuần" value={plan.weeklyMaxSessions} />
              <DetailItem label="Đặt cọc" value={formatCurrency(plan.depositAmount)} />
              <DetailItem label="Boost tìm kiếm" value={`x${plan.searchBoostWeight}`} />
              <DetailItem label="Số ngày được hoàn tiền" value={plan.refundEligibilityDays ?? 0} />
              <DetailItem
                label="Chính sách hoàn tiền"
                value={
                  plan.refundAmountType
                    ? `${plan.refundAmountType === "PERCENT" ? "Tỷ lệ %" : "Số tiền cố định"} - ${plan.refundAmountValue}`
                    : "Không áp dụng"
                }
              />
            </div>

            {plan.description && (
              <div>
                <h4 className="text-sm font-semibold text-slate-800">Mô tả</h4>
                <p className="mt-1 text-sm text-slate-600">{plan.description}</p>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              <DetailItem label="Tạo lúc" value={formatDateTime(plan.createdDate)} />
              <DetailItem label="Cập nhật" value={formatDateTime(plan.lastModifiedDate)} />
            </div>

            {plan.metrics && (
              <div className="grid gap-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 md:grid-cols-2">
                <h4 className="text-sm font-semibold text-slate-800 md:col-span-2">Thống kê sử dụng</h4>
                <DetailItem label="Tổng lượt đăng ký" value={plan.metrics.totalRegistrations} />
                <DetailItem label="Đang hoạt động" value={plan.metrics.activeCount} />
                <DetailItem label="Chờ thanh toán" value={plan.metrics.pendingPaymentCount} />
                <DetailItem label="Đã hoàn tiền" value={plan.metrics.refundedCount} />
                <DetailItem label="Đang áp dụng" value={plan.metrics.currentUsageCount} />
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

const DetailItem = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="space-y-1 rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="text-sm text-slate-800">{value ?? "—"}</p>
  </div>
)

export default SubscriptionPlanDetailDrawer
