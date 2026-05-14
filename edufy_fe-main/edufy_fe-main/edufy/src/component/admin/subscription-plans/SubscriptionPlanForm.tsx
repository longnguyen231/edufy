"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"

import Button from "@/src/component/admin/ui/button/Button"
import { Modal } from "@/src/component/admin/ui/modal"
import type { AdminSubscriptionPlanDetail, AdminSubscriptionPlanPayload, RefundAmountType } from "@/src/type/admin/subscription-plan"

type FormMode = "create" | "edit"

const DEFAULT_FORM: AdminSubscriptionPlanPayload = {
  code: "",
  name: "",
  description: "",
  durationMonths: 1,
  weeklyMaxSessions: 0,
  depositAmount: 0,
  searchBoostWeight: 1,
  refundEligibilityDays: 0,
  refundAmountType: null,
  refundAmountValue: 0,
}

interface SubscriptionPlanFormProps {
  mode: FormMode
  isOpen: boolean
  onClose: () => void
  initialData?: AdminSubscriptionPlanDetail | null
  isLoading?: boolean
  onSubmit: (payload: AdminSubscriptionPlanPayload) => Promise<void>
}

const parseNumber = (value: string, fallback = 0) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const formatMoneyInput = (value: number | string) => {
  const digits = String(value ?? "")
    .replace(/\D/g, "")
    .replace(/^0+(?!$)/, "")
  if (!digits) return ""
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
}

const SubscriptionPlanForm = ({ mode, isOpen, onClose, initialData, isLoading = false, onSubmit }: SubscriptionPlanFormProps) => {
  const [form, setForm] = useState<AdminSubscriptionPlanPayload>(DEFAULT_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      setForm(DEFAULT_FORM)
      setIsSubmitting(false)
      return
    }
    if (mode === "edit" && initialData) {
      setForm({
        code: initialData.code ?? "",
        name: initialData.name ?? "",
        description: initialData.description ?? "",
        durationMonths: Number(initialData.durationMonths ?? 0),
        weeklyMaxSessions: Number(initialData.weeklyMaxSessions ?? 0),
        depositAmount: Number(initialData.depositAmount ?? 0),
        searchBoostWeight: Number(initialData.searchBoostWeight ?? 0),
        refundEligibilityDays: Number(initialData.refundEligibilityDays ?? 0),
        refundAmountType: initialData.refundAmountType ?? null,
        refundAmountValue: Number(initialData.refundAmountValue ?? 0),
      })
    } else {
      setForm(DEFAULT_FORM)
    }
  }, [initialData, isOpen, mode])

  const handleChange =
    (field: keyof AdminSubscriptionPlanPayload) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value = event.target.value
      if (["durationMonths", "weeklyMaxSessions", "depositAmount", "searchBoostWeight", "refundEligibilityDays", "refundAmountValue"].includes(field)) {
        setForm((prev) => ({ ...prev, [field]: parseNumber(value, prev[field] as number) }))
      } else {
        setForm((prev) => ({ ...prev, [field]: value }))
      }
    }

  const handleRefundTypeChange = (value: RefundAmountType) => {
    setForm((prev) => ({ ...prev, refundAmountType: value }))
  }

  const validate = () => {
    if (!form.code.trim()) return "Mã gói không được để trống"
    if (!form.name.trim()) return "Tên gói không được để trống"
    if (form.durationMonths < 1) return "Thời hạn tối thiểu 1 tháng"
    if (form.depositAmount <= 0) return "Tiền đặt cọc phải lớn hơn 0"
    if (form.searchBoostWeight < 0) return "Search boost phải không âm"
    if (form.refundAmountType && form.refundAmountValue < 0) return "Giá trị hoàn tiền không hợp lệ"
    return null
  }

  const onSubmitForm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const error = validate()
    if (error) {
      toast.error(error)
      return
    }
    setIsSubmitting(true)
    try {
      const payload: AdminSubscriptionPlanPayload = {
        ...form,
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description?.trim() || "",
        refundAmountType: form.refundAmountType,
      }
      await onSubmit(payload)
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể lưu gói đăng ký"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const title = mode === "edit" ? "Chỉnh sửa gói đăng ký" : "Tạo gói đăng ký mới"

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto w-full max-w-4xl rounded-3xl bg-white shadow-2xl"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <form onSubmit={onSubmitForm} className="space-y-6 p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">Nhập thông tin gói đăng ký gia sư.</p>
        </div>

        {mode === "edit" && isLoading ? (
          <p className="text-sm text-slate-500">Đang tải dữ liệu gói...</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Mã gói *</label>
              <input
                value={form.code}
                onChange={handleChange("code")}
                required
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="VD: PRO_01"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Tên gói *</label>
              <input
                value={form.name}
                onChange={handleChange("name")}
                required
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Gói Premium 3 tháng"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-sm font-medium text-slate-700">Mô tả</label>
              <textarea
                value={form.description || ""}
                onChange={handleChange("description")}
                className="min-h-[72px] w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Thông tin ngắn gọn về quyền lợi, điều kiện..."
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Thời hạn (tháng) *</label>
              <input
                type="number"
                min={1}
                value={form.durationMonths}
                onChange={handleChange("durationMonths")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Buổi tối đa/tuần *</label>
              <input
                type="number"
                min={0}
                value={form.weeklyMaxSessions}
                onChange={handleChange("weeklyMaxSessions")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Tiền đặt cọc (VND) *</label>
              <input
                type="text"
                inputMode="numeric"
                value={form.depositAmount ? formatMoneyInput(form.depositAmount) : ""}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "")
                  setForm((prev) => ({ ...prev, depositAmount: parseNumber(digits, 0) }))
                }}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Độ ưu tiên tìm kiếm *</label>
              <input
                type="number"
                min={0}
                value={form.searchBoostWeight}
                onChange={handleChange("searchBoostWeight")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Số ngày cho phép hoàn tiền</label>
              <input
                type="number"
                min={0}
                value={form.refundEligibilityDays}
                onChange={handleChange("refundEligibilityDays")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Kiểu hoàn tiền</label>
              <select
                value={form.refundAmountType ?? ""}
                onChange={(event) => handleRefundTypeChange((event.target.value || null) as RefundAmountType)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Không áp dụng</option>
                <option value="PERCENT">Tỷ lệ %</option>
                <option value="FIXED">Số tiền cố định</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Giá trị hoàn tiền</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.refundAmountValue}
                onChange={handleChange("refundAmountValue")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <p className="text-xs text-slate-500">
                Nếu chọn % thì giá trị nằm trong khoảng 0 - 100. Nếu không áp dụng hoàn tiền, để 0.
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : mode === "edit" ? "Lưu thay đổi" : "Tạo gói"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default SubscriptionPlanForm
