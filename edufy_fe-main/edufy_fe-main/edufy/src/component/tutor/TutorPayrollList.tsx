"use client"

import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight, Loader2, Paperclip, RefreshCw, X } from "lucide-react"

import { cn } from "@/src/lib/utils"
import { Modal } from "@/src/component/admin/ui/modal"
import payrollService from "@/src/service/payroll"
import type { TutorPayrollSummary } from "@/src/type/payroll"

const statusBadgeConfig: Record<
  TutorPayrollSummary["status"],
  { label: string; description: string; badgeClass: string; dotClass: string }
> = {
  PENDING: {
    label: "Đang duyệt",
    description: "Chờ kế toán xác minh",
    badgeClass: "bg-amber-50 text-amber-700 border border-amber-100",
    dotClass: "bg-amber-500",
  },
  APPROVED: {
    label: "Đã duyệt",
    description: "Chuẩn bị giải ngân",
    badgeClass: "bg-cyan-50 text-cyan-700 border border-cyan-100",
    dotClass: "bg-cyan-500",
  },
  REJECTED: {
    label: "Bị từ chối",
    description: "Cần bổ sung thông tin",
    badgeClass: "bg-rose-50 text-rose-700 border border-rose-100",
    dotClass: "bg-rose-500",
  },
  COMPLETED: {
    label: "Đã chuyển khoản",
    description: "Thanh toán thành công",
    badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-100",
    dotClass: "bg-emerald-500",
  },
}

const formatPayrollPeriod = (month: number, year: number) => {
  const safeMonth = Number.isFinite(month) ? String(month).padStart(2, "0") : "--"
  const safeYear = Number.isFinite(year) ? year : "----"
  return `Tháng ${safeMonth}/${safeYear}`
}

const formatPayrollTimestamp = (value?: string | null) => {
  if (!value) {
    return "Chưa cập nhật"
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return "Chưa cập nhật"
  }
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed)
}

const resolveStatusMeta = (status: TutorPayrollSummary["status"]) =>
  statusBadgeConfig[status] ?? {
    label: "Chưa xác định",
    description: "Đang cập nhật",
    badgeClass: "bg-slate-50 text-slate-600 border border-slate-100",
    dotClass: "bg-slate-400",
  }

const formatCurrencyValue = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value)

const isImageUrl = (value: string) => {
  const normalized = value.trim().toLowerCase()
  if (normalized.startsWith("data:image")) {
    return true
  }
  const [cleanUrl] = normalized.split(/[?#]/)
  return /\.(png|jpe?g|gif|bmp|webp|svg)$/.test(cleanUrl)
}

const TutorPayrollList = () => {
  const [payrolls, setPayrolls] = useState<TutorPayrollSummary[]>([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attachmentTarget, setAttachmentTarget] = useState<TutorPayrollSummary | null>(null)
  const [attachmentUrls, setAttachmentUrls] = useState<string[]>([])
  const [isAttachmentLoading, setAttachmentLoading] = useState(false)
  const [attachmentError, setAttachmentError] = useState<string | null>(null)

  useEffect(() => {
    const fetchPayrolls = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await payrollService.getTutorPayrolls()
        setPayrolls(data)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Không thể tải danh sách lương."
        setError(message)
      } finally {
        setLoading(false)
      }
    }
    void fetchPayrolls()
  }, [])

  const handleOpenAttachmentModal = (payroll: TutorPayrollSummary) => {
    setAttachmentTarget(payroll)
    setAttachmentUrls([])
    setAttachmentError(null)
    setAttachmentLoading(true)
    void payrollService
      .getTutorPayrollAttachments(payroll.id)
      .then((urls) => setAttachmentUrls(urls))
      .catch((err) => {
        const message = err instanceof Error ? err.message : "Không thể tải chứng từ."
        setAttachmentError(message)
      })
      .finally(() => {
        setAttachmentLoading(false)
      })
  }

  const handleCloseAttachmentModal = () => {
    if (isAttachmentLoading) {
      return
    }
    setAttachmentTarget(null)
    setAttachmentUrls([])
    setAttachmentError(null)
  }

  const handleRetryAttachment = () => {
    if (!attachmentTarget) {
      return
    }
    handleOpenAttachmentModal(attachmentTarget)
  }

  return (
    <section className="container mx-auto max-w-5xl space-y-6">
      <div id="payroll-current" className="space-y-2 text-center">
        <h1 className="text-3xl font-black text-slate-900">Theo dõi các kỳ lương đã gửi yêu cầu</h1>
        <p className="text-sm text-slate-500">Kiểm tra trạng thái và thông tin chuyển khoản chi tiết.</p>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="rounded-3xl border border-slate-100 bg-white/95 px-6 py-12 text-center text-slate-500">
            <div className="flex items-center justify-center gap-3 text-sm">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span>Đang tải danh sách kỳ lương…</span>
            </div>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-100 bg-rose-50/90 px-6 py-8 text-center text-rose-600">
            <p className="font-semibold">{error}</p>
            <p className="mt-2 text-xs text-rose-500">Vui lòng thử lại sau ít phút.</p>
          </div>
        ) : payrolls.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-10 text-center text-slate-600">
            <p className="font-semibold">Chưa có kỳ lương nào.</p>
            <p className="mt-1 text-sm text-slate-500">Hoàn tất buổi dạy và gửi yêu cầu nhận lương để hiển thị tại đây.</p>
          </div>
        ) : (
          payrolls.map((item) => {
            const statusMeta = resolveStatusMeta(item.status)
            const periodLabel = formatPayrollPeriod(item.month, item.year)
            const createdLabel = formatPayrollTimestamp(item.createdAt)
            const updatedLabel = formatPayrollTimestamp(item.updatedAt ?? item.createdAt)
            const amount = item.totalAmount ?? item.amount

            return (
              <article
                key={item.id}
                className="rounded-3xl border border-orange-100 bg-white/95 p-6 shadow-[0_24px_64px_-32px_rgba(249,115,22,0.3)] transition hover:border-orange-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-orange-500">Trạng thái kỳ lương</p>
                    <h3 className="mt-1 text-2xl font-bold text-slate-900">{periodLabel}</h3>
                    <p className="text-xs text-slate-500">Tạo ngày {createdLabel}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-semibold",
                        statusMeta.badgeClass,
                      )}
                    >
                      <span className={cn("h-2 w-2 rounded-full", statusMeta.dotClass)} />
                      {statusMeta.label}
                    </span>
                    <p className="mt-1 text-[11px] text-slate-500">{statusMeta.description}</p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-4">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ngân hàng</p>
                    <p className="mt-1 text-base font-semibold text-slate-900">{item.bankName}</p>
                    <p className="text-xs text-slate-500">{item.shortName ?? item.bankName}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Chủ tài khoản</p>
                    <p className="mt-1 text-base font-semibold text-slate-900">{item.accountName}</p>
                    <p className="font-mono text-xs text-slate-500">{item.accountNumber}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Thời gian</p>
                    <p className="mt-1 text-base font-semibold text-slate-900">{periodLabel}</p>
                    <p className="text-xs text-slate-500">Cập nhật lần cuối {updatedLabel}</p>
                  </div>
                  <div className="rounded-2xl border border-orange-100 bg-orange-50/80 px-4 py-3 text-right">
                    <p className="text-xs font-semibold uppercase tracking-wide text-orange-500">Giá trị yêu cầu</p>
                    <p className="mt-1 text-2xl font-black text-orange-500">{formatCurrencyValue(amount)}</p>
                    <p className="text-xs text-orange-600/80">Đã gồm các buổi đã xác nhận</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-start justify-between gap-3 border-t border-dashed border-slate-200 pt-4 text-sm">
                  <div className="space-y-1 text-slate-500">
                    <p>Ghi chú gia sư: {item.tutorReason?.trim() || "Chưa cung cấp"}</p>
                    <p>Phản hồi của admin: {item.adminReason?.trim() || "Không có"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <ButtonLink href={`/tutor/payroll/${item.id}/sessions`}>
                      Xem buổi học
                    </ButtonLink>
                    <button
                      type="button"
                      className="inline-flex items-center cursor-pointer gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                      onClick={() => handleOpenAttachmentModal(item)}
                    >
                      <Paperclip className="h-4 w-4" />
                      Xem chứng từ
                    </button>
                  </div>
                </div>
              </article>
            )
          })
        )}
      </div>

      <div className="rounded-3xl border border-orange-200 bg-orange-50/80 p-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-orange-500">Sẵn sàng gửi yêu cầu?</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-900">Làm đơn nhận lương sau khi đã kiểm tra thông tin</h3>
        <p className="mt-2 text-sm text-slate-600">
          Đảm bảo bạn đã đối chiếu số liệu, chứng từ và trạng thái bên trên trước khi gửi biểu mẫu chính thức tới đội ngũ kế toán.
        </p>
        <div className="mt-4 flex justify-center">
          <Link
            href="/tutor/payroll/request"
            className="inline-flex items-center justify-center rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-200/60 transition hover:bg-orange-600"
          >
            Làm đơn nhận lương
          </Link>
        </div>
      </div>

      <AttachmentModal
        payroll={attachmentTarget}
        urls={attachmentUrls}
        isLoading={isAttachmentLoading}
        error={attachmentError}
        onClose={handleCloseAttachmentModal}
        onRetry={handleRetryAttachment}
      />
    </section>
  )
}

export default TutorPayrollList

const ButtonLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link
    href={href}
    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
  >
    {children}
  </Link>
)

type AttachmentModalProps = {
  payroll: TutorPayrollSummary | null
  urls: string[]
  isLoading: boolean
  error: string | null
  onClose: () => void
  onRetry: () => void
}

const AttachmentModal = ({ payroll, urls, isLoading, error, onClose, onRetry }: AttachmentModalProps) => {
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    setActiveIndex(0)
  }, [payroll?.id, urls.length])

  if (!payroll) {
    return null
  }

  const goTo = (direction: number) => {
    if (urls.length === 0) return
    setActiveIndex((prev) => {
      const next = prev + direction
      if (next < 0) {
        return urls.length - 1
      }
      if (next >= urls.length) {
        return 0
      }
      return next
    })
  }

  const currentUrl = urls[activeIndex]
  const currentIsImage = currentUrl ? isImageUrl(currentUrl) : false

  return (
    <Modal
      isOpen={Boolean(payroll)}
      onClose={onClose}
      className="mx-auto w-full max-w-3xl rounded-[28px] border border-white/30 bg-white/95 p-0 shadow-[0_32px_120px_-40px_rgba(15,23,42,0.5)]"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-primary/70">Chứng từ kỳ lương</p>
            <h3 className="mt-2 text-2xl font-bold text-slate-900">Chứng từ hệ thống</h3>
            <p className="mt-1 text-sm text-slate-500">Xem, kiểm tra trực tiếp chứng từ ngay trên trang.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng popup"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-slate-100 bg-white/90 px-6 py-16 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span>Đang tải chứng từ…</span>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 px-6 py-6 text-center text-rose-600">
            <p>{error}</p>
            <button
              type="button"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 transition hover:border-rose-300 hover:text-rose-700"
              onClick={onRetry}
            >
              <RefreshCw className="h-4 w-4" />
              Thử lại
            </button>
          </div>
        ) : urls.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-500">
            Chưa có chứng từ nào.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-slate-50/60">
              {currentIsImage ? (
                <img
                  src={currentUrl}
                  alt={`Chứng từ ${activeIndex + 1}`}
                  className="h-[420px] w-full object-contain bg-black/5"
                />
              ) : (
                <div className="flex h-[320px] flex-col items-center justify-center gap-3 p-6 text-center">
                  <Paperclip className="h-10 w-10 text-slate-400" />
                  <p className="text-sm text-slate-600">
                    Không thể xem trước tệp này. Nhấn nút bên dưới để mở trong tab mới.
                  </p>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary/90"
                  >
                    Mở chứng từ
                  </a>
                </div>
              )}

              {urls.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Xem chứng từ trước"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-slate-700 shadow hover:bg-white cursor-pointer"
                    onClick={() => goTo(-1)}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Xem chứng từ kế tiếp"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-slate-700 shadow hover:bg-white cursor-pointer"
                    onClick={() => goTo(1)}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              ) : null}

              {urls.length > 0 ? (
                <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
                  {activeIndex + 1} / {urls.length}
                </p>
              ) : null}
            </div>

            <div className="grid gap-2 sm:grid-cols-4">
              {urls.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={cn(
                    "relative flex h-20 items-center justify-center rounded-2xl border",
                    index === activeIndex
                      ? "border-primary bg-primary/5"
                      : "border-slate-200 bg-white",
                  )}
                >
                  {isImageUrl(url) ? (
                    <img src={url} alt={`Thumb ${index + 1}`} className="h-full w-full rounded-2xl object-cover" />
                  ) : (
                    <Paperclip className="h-5 w-5 text-slate-500" />
                  )}
                  <span className="sr-only">Chứng từ {index + 1}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
