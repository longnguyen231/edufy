"use client"

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import { Controller, useForm } from "react-hook-form"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  CircleDollarSign,
  ExternalLink,
  Filter,
  Landmark,
  Loader2,
  Paperclip,
  Receipt,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
  X,
} from "lucide-react"
import { z } from "zod"

import Footer from "@/src/component/Footer"
import Header from "@/src/component/Header"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import { useAuth } from "@/src/hook/useAuth"
import studentRefundService from "@/src/service/refund"
import type { RefundDetailData, RefundListFilters, RefundStatus, RefundSummary } from "@/src/type/refund"
import { formatVndInput, parseVndInputToNumber } from "@/src/util/currency"
import { formatSessionDate, formatSessionHour, formatSessionPrice } from "@/src/util/session"

const amountSchema = z
  .string()
  .optional()
  .transform((value) => {
    if (!value) {
      return ""
    }
    const trimmed = value.trim()
    return trimmed
  })
  .refine((value) => {
    if (!value) {
      return true
    }
    const parsed = parseVndInputToNumber(value)
    return parsed === null || parsed >= 0
  }, "Vui lòng nhập số không âm.")

const filterSchema = z.object({
  bankName: z.string().optional(),
  accountName: z.string().optional(),
  accountNumber: z.string().optional(),
  status: z.string().optional(),
  minAmount: amountSchema,
  maxAmount: amountSchema,
})

type FilterFormValues = z.infer<typeof filterSchema>

type ActiveFilters = {
  bankName: string
  accountName: string
  accountNumber: string
  status: RefundStatus | ""
  minAmount: string
  maxAmount: string
}

const statusLabelMap: Record<RefundStatus, string> = {
  PENDING: "Đang chờ duyệt",
  PENDING_PAYMENT: "Chờ chuyển khoản",
  COMPLETED: "Hoàn tất",
  REJECTED: "Bị từ chối",
}

const statusColorMap: Record<RefundStatus, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PENDING_PAYMENT: "bg-sky-100 text-sky-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-rose-100 text-rose-700",
}

const statusGuidanceMap: Record<RefundStatus, string> = {
  PENDING: "Yêu cầu của bạn đang được đội ngũ tài chính kiểm tra và xác thực thông tin thanh toán.",
  PENDING_PAYMENT:
    "Yêu cầu đã được duyệt. Đội ngũ tài chính đang tiến hành chuyển khoản vào tài khoản của bạn.",
  COMPLETED: "Quy trình hoàn tiền đã hoàn tất. Nếu chưa nhận được tiền, vui lòng thông báo cho chúng tôi.",
  REJECTED: "Yêu cầu bị từ chối. Vui lòng kiểm tra email để biết thêm chi tiết hoặc liên hệ đội ngũ hỗ trợ.",
}

const STATUS_FILTER_OPTIONS: Array<{ value: "" | RefundStatus; label: string }> = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "PENDING", label: statusLabelMap.PENDING },
  { value: "PENDING_PAYMENT", label: statusLabelMap.PENDING_PAYMENT },
  { value: "COMPLETED", label: statusLabelMap.COMPLETED },
  { value: "REJECTED", label: statusLabelMap.REJECTED },
]

const formatCurrency = (value: number) => {
  if (!Number.isFinite(value)) {
    return "0 ₫"
  }
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value)
}

const getReplyText = (value?: string | null) => {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : "Đội ngũ Edufy chưa để lại phản hồi."
}

const isLikelyImageUrl = (value: string) => {
  const normalized = value.trim().toLowerCase()
  if (normalized.startsWith("data:image")) {
    return true
  }
  const [cleanUrl] = normalized.split(/[?#]/)
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/.test(cleanUrl)
}

const getFileNameFromUrl = (value: string) => {
  if (!value || value.startsWith("data:")) {
    return ""
  }
  try {
    const parsed = new URL(value)
    const segments = parsed.pathname.split("/").filter(Boolean)
    return segments.pop() ?? ""
  } catch (_error) {
    return ""
  }
}

const RefundStatusBadge = ({ status }: { status: RefundStatus }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold 
      ${statusColorMap[status]}`}
  >
    <Sparkles className="h-3 w-3" />
    {statusLabelMap[status]}
  </span>
)

type RefundDetailModalProps = {
  open: boolean
  summary: RefundSummary | null
  detail: RefundDetailData | null
  isLoading: boolean
  error: Error | null
  onClose: () => void
  onRetry: () => void
}

const RefundDetailModal = ({ open, summary, detail, isLoading, error, onClose, onRetry }: RefundDetailModalProps) => {
  if (!open || !summary) {
    return null
  }

  const refundInfo = detail?.refund ?? null
  const studentInfo = detail?.student ?? null
  const sessionInfo = detail?.session ?? null
  const replyDisplay = getReplyText(refundInfo?.reply ?? summary.reply ?? null)
  const attachmentUrls = useMemo(() => {
    const detailImages = Array.isArray(refundInfo?.images) ? refundInfo.images : []
    const detailUrls = Array.isArray(refundInfo?.urls) ? refundInfo.urls : []
    const transferProof = typeof refundInfo?.transferProofUrl === "string" ? [refundInfo.transferProofUrl] : []
    const summaryUrls = Array.isArray(summary.urls) ? summary.urls : []
    const summaryProof = typeof summary.transferProofUrl === "string" ? [summary.transferProofUrl] : []
    const merged = [...detailImages, ...detailUrls, ...summaryUrls, ...summaryProof, ...transferProof]
    const normalized = merged
      .map((value) => (typeof value === "string" ? value.trim() : ""))
      .filter((value) => value.length > 0)
    return Array.from(new Set(normalized))
  }, [refundInfo?.images, refundInfo?.urls, refundInfo?.transferProofUrl, summary.urls, summary.transferProofUrl])

  const imageUrls = useMemo(() => attachmentUrls.filter((url) => isLikelyImageUrl(url)), [attachmentUrls])
  const fileUrls = useMemo(() => attachmentUrls.filter((url) => !isLikelyImageUrl(url)), [attachmentUrls])
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false)
  const [activeImageIndex, setActiveImageIndex] = useState(0)

  useEffect(() => {
    if (!open) {
      setIsImageViewerOpen(false)
      setActiveImageIndex(0)
      return
    }
    if (imageUrls.length === 0) {
      setIsImageViewerOpen(false)
      setActiveImageIndex(0)
    } else if (activeImageIndex >= imageUrls.length) {
      setActiveImageIndex(0)
    }
  }, [open, imageUrls.length, activeImageIndex])

  const studentFullName = studentInfo
    ? [studentInfo.firstName, studentInfo.lastName].filter(Boolean).join(" ") || summary.studentName
    : summary.studentName

  const openImageViewer = (index: number) => {
    if (imageUrls.length === 0) {
      return
    }
    setActiveImageIndex(index)
    setIsImageViewerOpen(true)
  }

  const closeImageViewer = () => {
    setIsImageViewerOpen(false)
  }

  const showPrevImage = () => {
    if (imageUrls.length <= 1) {
      return
    }
    setActiveImageIndex((current) => (current - 1 + imageUrls.length) % imageUrls.length)
  }

  const showNextImage = () => {
    if (imageUrls.length <= 1) {
      return
    }
    setActiveImageIndex((current) => (current + 1) % imageUrls.length)
  }

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/70 px-4 py-10 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-[32px] border border-white/30 bg-white/95 shadow-[0_40px_120px_-32px_rgba(15,23,42,0.6)]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-orange-200/40 blur-3xl" />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-6 top-6 z-[2] rounded-full bg-white/80 p-2 text-slate-500 shadow hover:bg-white cursor-pointer hover:cursor-pointer"
        >
          <X className="h-5 w-5" />
          <span className="sr-only">Đóng</span>
        </button>
        <div className="relative z-[1] space-y-8 p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pr-16">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary/70">Chi tiết yêu cầu</p>            
              <p className="text-sm text-slate-500">Cập nhật trạng thái xử lý và thông tin ngân hàng đi kèm yêu cầu này.</p>
            </div>
            <RefundStatusBadge status={summary.status} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-inner">
                <div className="flex items-center gap-3 text-slate-500">
                  <Landmark className="h-5 w-5 text-primary" />
                  <span className="text-sm font-semibold text-slate-800">Số tiền và tài khoản nhận</span>
                </div>
                <p className="mt-4 text-3xl font-black text-slate-900">{formatCurrency(summary.amount)}</p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
                    <p className="text-xs text-slate-400">Ngân hàng</p>
                    <p className="mt-1 font-semibold text-slate-800">{refundInfo?.bankName ?? summary.bankName}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
                    <p className="text-xs text-slate-400">Chủ tài khoản</p>
                    <p className="mt-1 font-semibold text-slate-800">{refundInfo?.accountName ?? summary.accountName}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
                    <p className="text-xs text-slate-400">Số tài khoản</p>
                    <p className="mt-1 font-mono text-base font-semibold text-slate-900">{refundInfo?.accountNumber ?? summary.accountNumber}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
                    <p className="text-xs text-slate-400">Trạng thái</p>
                    <p className="mt-1 font-semibold text-slate-800">{statusLabelMap[summary.status]}</p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl border border-orange-200/70 bg-gradient-to-r from-orange-50 via-white to-orange-50 px-4 py-3 text-sm text-slate-700">
                  <p className="text-xs font-semibold text-orange-400">Lý do hoàn tiền</p>
                  <p className="mt-1 leading-relaxed">{refundInfo?.reason ?? summary.reason}</p>
                </div>
                <div className="mt-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700">
                  <p className="text-xs font-semibold text-slate-400">Phản hồi từ Edufy</p>
                  <p className="mt-1 leading-relaxed">{replyDisplay}</p>
                </div>
                {imageUrls.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ảnh minh chứng</p>
                    <div
                      role="button"
                      tabIndex={0}
                      className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-inner outline-none transition focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer"
                      onClick={() => openImageViewer(0)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault()
                          openImageViewer(0)
                        }
                      }}
                    >
                      <img
                        src={imageUrls[0]}
                        alt="Ảnh minh chứng"
                        className="h-56 w-full object-cover transition duration-300 group-hover:scale-[1.01]"
                      />
                      <span className="absolute left-4 top-4 inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-800 shadow">
                        {imageUrls.length} ảnh
                      </span>
                    </div>
                  </div>
                ) : null}
                {fileUrls.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tệp đính kèm khác</p>
                    {fileUrls.map((url, index) => {
                      const fallbackLabel = `Tệp đính kèm #${index + 1}`
                      const fileName = getFileNameFromUrl(url)
                      return (
                        <a
                          key={`${url}-${index}`}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 shadow-inner transition hover:border-primary/40"
                        >
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500">
                            <Paperclip className="h-5 w-5" />
                          </span>
                          <span className="flex-1 truncate font-semibold text-slate-800">{fileName || fallbackLabel}</span>
                          <span className="rounded-full border border-slate-200 bg-white p-2 text-slate-400 transition group-hover:border-primary/30 group-hover:text-primary" aria-hidden="true">
                            <ExternalLink className="h-4 w-4" />
                          </span>
                          <span className="sr-only">Mở {fileName || fallbackLabel} trong tab mới</span>
                        </a>
                      )
                    })}
                  </div>
                ) : null}
              </div>

              <div className="rounded-3xl border border-slate-200/70 bg-slate-50/90 p-6">
                <div className="flex items-center gap-3 text-slate-500">
                  <User className="h-5 w-5 text-primary" />
                  <span className="text-sm font-semibold text-slate-800">Học viên sở hữu yêu cầu</span>
                </div>
                <div className="mt-4 space-y-2">
                  <p className="text-lg font-semibold text-slate-900">{studentFullName}</p>
                  {studentInfo ? (
                    <p className="text-sm text-slate-500">{studentInfo.email}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {studentInfo ? (
                      <span className="rounded-full bg-emerald-100 px-3 py-1 font-semibold text-emerald-700">
                        Tài khoản: {studentInfo.username}
                      </span>
                    ) : null}
                    {studentInfo ? (
                      <span
                        className={`rounded-full px-3 py-1 font-semibold ${studentInfo.verified ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-700"
                          }`}
                      >
                        {studentInfo.verified ? "Đã xác thực" : "Chưa xác thực"}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-inner">
                <div className="flex items-center gap-3 text-slate-500">
                  <BookOpen className="h-5 w-5 text-primary" />
                  <span className="text-sm font-semibold text-slate-800">Buổi học liên quan</span>
                </div>
                {sessionInfo ? (
                  <div className="mt-4 space-y-3 text-sm text-slate-600">
                    <div>
                      <p className="text-xs text-slate-400">Tên buổi học</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{sessionInfo.name}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-400">Ngày học</p>
                        <p className="mt-1 flex items-center gap-2 font-semibold text-slate-800">
                          <CalendarClock className="h-4 w-4 text-primary" />
                          {formatSessionDate(sessionInfo.date)}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-400">Khung giờ</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {formatSessionHour(sessionInfo.startHour)} - {formatSessionHour(sessionInfo.endHour)}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      <p className="text-xs text-slate-400">Học phí buổi học</p>
                      <p className="mt-1 font-semibold text-slate-800">{formatSessionPrice(sessionInfo.price)}</p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">Không có buổi học nào được liên kết với yêu cầu này.</p>
                )}
              </div>

            </div>
          </div>

          {isLoading ? (
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>Đang tải chi tiết mới nhất…</span>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-sm text-rose-600">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{error.message}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button
                  type="button"
                  size="sm"
                  className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={onRetry}
                >
                  Thử tải lại
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-slate-600 hover:text-slate-800"
                  onClick={onClose}
                >
                  Đóng cửa sổ
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      {isImageViewerOpen && imageUrls.length > 0 ? (
        <div className="fixed inset-0 z-[1300] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-950/80" onClick={closeImageViewer} />
          <div className="relative z-[1] flex w-full max-w-5xl flex-col gap-4 px-6">
            <div className="flex items-center justify-between text-white">
              <span className="text-sm font-semibold">
                Ảnh {activeImageIndex + 1} / {imageUrls.length}
              </span>
              <button
                type="button"
                onClick={closeImageViewer}
                className="rounded-full border border-white/30 bg-white/10 p-2 text-white transition hover:bg-white/20"
              >
                <X className="h-5 w-5" />
                <span className="sr-only">Đóng trình xem ảnh</span>
              </button>
            </div>
            <div className="relative flex items-center justify-center">
              {imageUrls.length > 1 ? (
                <button
                  type="button"
                  onClick={showPrevImage}
                  className="absolute left-0 z-[2] rounded-full bg-white/80 p-2 text-slate-700 shadow hover:bg-white"
                >
                  <ArrowLeft className="h-5 w-5" />
                  <span className="sr-only">Ảnh trước</span>
                </button>
              ) : null}
              <img
                src={imageUrls[activeImageIndex]}
                alt={`Ảnh minh chứng ${activeImageIndex + 1}`}
                className="max-h-[70vh] w-full rounded-2xl object-contain"
              />
              {imageUrls.length > 1 ? (
                <button
                  type="button"
                  onClick={showNextImage}
                  className="absolute right-0 z-[2] rounded-full bg-white/80 p-2 text-slate-700 shadow hover:bg-white"
                >
                  <ArrowRight className="h-5 w-5" />
                  <span className="sr-only">Ảnh tiếp theo</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

type StatusDropdownProps = {
  field: {
    name: string
    value: string | null | undefined
    onChange: (value: string) => void
    onBlur: () => void
    ref: (instance: HTMLInputElement | null) => void
  }
  options: Array<{ value: "" | RefundStatus; label: string }>
  disabled?: boolean
}

const StatusDropdown = ({ field, options, disabled }: StatusDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const { name, value, onChange, onBlur, ref } = field
  const currentValue = value ?? ""

  const selectedOption = options.find((option) => option.value === currentValue)

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        onBlur()
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen, onBlur])

  useEffect(() => {
    if (disabled) {
      setIsOpen(false)
    }
  }, [disabled])

  const handleSelect = (value: string) => {
    onChange(value)
    setIsOpen(false)
    onBlur()
  }

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name={name} value={currentValue} ref={ref} />
      <button
        type="button"
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev)
          }
        }}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 hover:border-primary/40"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onBlur={(event) => {
          const nextFocused = event.relatedTarget as Node | null
          if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
            onBlur()
          }
        }}
      >
        <span className="truncate">{selectedOption?.label ?? "Tất cả trạng thái"}</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen ? (
        <div
          className="absolute left-0 top-full z-20 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-[0_28px_56px_-24px_rgba(15,23,42,0.24)] backdrop-blur"
          role="listbox"
          aria-label="Trạng thái hoàn tiền"
        >
          <div className="max-h-56 overflow-y-auto p-1">
            {options.map((option) => {
              const optionValue = option.value || ""
              const isActive = optionValue === currentValue
              return (
                <button
                  key={optionValue || "all"}
                  type="button"
                  onClick={() => handleSelect(optionValue)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${isActive ? "bg-primary/10 text-primary" : "hover:bg-primary/5"
                    }`}
                  role="option"
                  aria-selected={isActive}
                >
                  <span>{option.label}</span>
                  {isActive ? <Check className="h-4 w-4" /> : null}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}

const buildFilters = (values: ActiveFilters): RefundListFilters => {
  const normalize = (value: string) => {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : null
  }

  const parseAmount = (value: string) => parseVndInputToNumber(value)

  return {
    bankName: normalize(values.bankName),
    accountName: normalize(values.accountName),
    accountNumber: normalize(values.accountNumber),
    status: values.status ? (values.status as RefundStatus) : null,
    minAmount: parseAmount(values.minAmount),
    maxAmount: parseAmount(values.maxAmount),
  }
}

const StudentRefundsPage = () => {
  const router = useRouter()
  const { isAuthenticated, user } = useAuth()
  const [page, setPage] = useState(0)
  const [activeFilters, setActiveFilters] = useState<ActiveFilters>({
    bankName: "",
    accountName: "",
    accountNumber: "",
    status: "",
    minAmount: "",
    maxAmount: "",
  })
  const [detailTarget, setDetailTarget] = useState<RefundSummary | null>(null)

  const filterForm = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: activeFilters,
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    control,
  } = filterForm

  const formatAmountDisplay = formatVndInput

  const queryKey = useMemo(() => ["student-refunds", page, activeFilters], [page, activeFilters])

  const profileHref = useMemo(() => {
    const id = (user as { id?: string } | null)?.id
    return id ? `/profile/${id}` : "/profile"
  }, [user])

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: () =>
      studentRefundService.getStudentRefunds({
        page,
        size: 10,
        filters: buildFilters(activeFilters),
      }),
    enabled: isAuthenticated,
    placeholderData: (previousData) => previousData,
  })

  const selectedRefundId = detailTarget?.id ?? null

  const {
    data: refundDetail,
    isLoading: isDetailLoading,
    error: detailQueryError,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ["student-refund-detail", selectedRefundId],
    queryFn: () => {
      if (!selectedRefundId) {
        throw new Error("Thiếu mã yêu cầu hoàn tiền.")
      }
      return studentRefundService.getStudentRefundDetail(selectedRefundId)
    },
    enabled: Boolean(selectedRefundId),
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  })

  const detailError = detailQueryError instanceof Error ? detailQueryError : null

  const handleFilterSubmit = (values: FilterFormValues) => {
    const normalized: ActiveFilters = {
      bankName: values.bankName?.trim() ?? "",
      accountName: values.accountName?.trim() ?? "",
      accountNumber: values.accountNumber?.trim() ?? "",
      status: (values.status?.trim() as RefundStatus | "") || "",
      minAmount: values.minAmount ?? "",
      maxAmount: values.maxAmount ?? "",
    }
    setPage(0)
    setActiveFilters(normalized)
  }

  const handleResetFilters = () => {
    reset({
      bankName: "",
      accountName: "",
      accountNumber: "",
      status: "",
      minAmount: "",
      maxAmount: "",
    })
    setActiveFilters({
      bankName: "",
      accountName: "",
      accountNumber: "",
      status: "",
      minAmount: "",
      maxAmount: "",
    })
    setPage(0)
  }

  const handleOpenDetailModal = (refund: RefundSummary) => {
    setDetailTarget(refund)
  }

  const handleCloseDetailModal = () => {
    setDetailTarget(null)
  }

  const total = data?.metadata.total ?? 0
  const size = data?.metadata.size ?? 10
  const totalPages = Math.max(1, Math.ceil(total / size))
  const isFirstPage = page <= 0
  const isLastPage = page >= totalPages - 1

  const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>, refund: RefundSummary) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      handleOpenDetailModal(refund)
    }
  }

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <div className="rounded-[28px] border border-white/50 bg-white/90 p-10 text-center shadow-[0_32px_72px_-32px_rgba(15,23,42,0.18)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 text-orange-500">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-2xl font-semibold text-slate-900">Bạn cần đăng nhập để xem lịch sử hoàn học phí</h2>
          <p className="mt-3 text-sm text-slate-600">
            Hãy đăng nhập bằng tài khoản học viên để hệ thống hiển thị các yêu cầu hoàn tiền đã gửi.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/">Đăng nhập ngay</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={() => router.push("/tutor")}
            >
              Khám phá gia sư
            </Button>
          </div>
        </div>
      )
    }

    if (isLoading && !data) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[28px] border border-white/40 bg-white/95 p-16 shadow-[0_32px_72px_-32px_rgba(15,23,42,0.2)]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-slate-600">Đang tải danh sách yêu cầu hoàn tiền…</p>
        </div>
      )
    }

    if (isError) {
      return (
        <div className="flex flex-col items-center gap-4 rounded-[28px] border border-rose-200 bg-rose-50/80 p-12 text-center text-rose-600 shadow-[0_32px_72px_-32px_rgba(244,63,94,0.2)]">
          <AlertCircle className="h-8 w-8" />
          <p className="text-sm font-semibold">
            {error instanceof Error ? error.message : "Không thể tải dữ liệu hoàn tiền."}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="gap-2 text-rose-600 hover:text-rose-700"
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <ArrowLeft className="h-4 w-4" />
            Thử lại
          </Button>
        </div>
      )
    }

    const items = data?.data ?? []

    if (items.length === 0) {
      return (
        <div className="flex flex-col items-center gap-4 rounded-[28px] border border-white/40 bg-white/95 p-16 text-center shadow-[0_32px_72px_-32px_rgba(15,23,42,0.2)]">
          <Receipt className="h-10 w-10 text-primary" />
          <h3 className="text-lg font-semibold text-slate-900">Chưa có yêu cầu hoàn tiền nào</h3>
          <p className="max-w-md text-sm text-slate-600">
            Khi bạn gửi yêu cầu hoàn học phí, hệ thống sẽ hiển thị tại đây. Bạn có thể bắt đầu bằng cách tạo yêu cầu mới.
          </p>
          <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90" asChild>
            <Link href="/refunds/create">
              <CircleDollarSign className="h-4 w-4" />
              Tạo yêu cầu hoàn tiền
            </Link>
          </Button>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        {items.map((refund) => {
          const replyContent = getReplyText(refund.reply ?? null)

          return (
            <div
              key={refund.id}
              role="button"
              tabIndex={0}
              aria-label={`Xem chi tiết hoàn tiền ${refund.studentName}`}
              onClick={() => handleOpenDetailModal(refund)}
              onKeyDown={(event) => handleCardKeyDown(event, refund)}
              className="group relative overflow-hidden rounded-[28px] border border-white/40 bg-white/95 p-8 shadow-[0_32px_72px_-32px_rgba(15,23,42,0.18)] transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_40px_90px_-32px_rgba(15,23,42,0.25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer"
            >
              <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-primary/5 blur-3xl" aria-hidden="true" />
              <div className="relative z-[1] flex flex-col gap-6">
                <div className="space-y-4">
                  <RefundStatusBadge status={refund.status} />
                  <div className="flex items-center gap-3 text-slate-500">
                    <Wallet className="h-5 w-5 text-primary" />
                    <span className="text-xs text-primary/70">Số tiền hoàn</span>
                  </div>
                  <p className="text-3xl font-black text-slate-900">{formatCurrency(refund.amount)}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm">
                      <p className="text-xs font-semibold text-slate-400">Ngân hàng</p>
                      <p className="mt-1 font-semibold text-slate-800">{refund.bankName}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm">
                      <p className="text-xs font-semibold text-slate-400">Chủ tài khoản</p>
                      <p className="mt-1 font-semibold text-slate-800">{refund.accountName}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm">
                      <p className="text-xs font-semibold text-slate-400">Số tài khoản</p>
                      <p className="mt-1 font-semibold text-slate-800">{refund.accountNumber}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200/70 bg-white px-4 py-3 text-sm">
                      <p className="text-xs font-semibold text-slate-400">Học viên</p>
                      <p className="mt-1 font-semibold text-slate-800">{refund.studentName}</p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-orange-200/70 bg-gradient-to-r from-orange-50 via-white to-orange-50 px-5 py-4 text-sm text-slate-700">
                    <p className="text-xs font-semibold text-orange-400">Lý do hoàn tiền</p>
                    <p className="mt-1 text-sm text-slate-700">{refund.reason}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white px-5 py-4 text-sm text-slate-700">
                    <p className="text-xs font-semibold text-slate-400">Phản hồi từ Edufy</p>
                    <p className="mt-1 text-sm text-slate-700">{replyContent}</p>
                  </div>
                </div>
              </div>
              <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary transition group-hover:gap-3">
                Xem chi tiết
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </div>
            </div>
          )
        })}

        <div className="flex flex-col items-center justify-between gap-4 rounded-[24px] border border-white/40 bg-white/95 p-6 text-sm text-slate-600 shadow-[0_24px_54px_-24px_rgba(15,23,42,0.18)] sm:flex-row">
          <div>
            Trang {page + 1} / {totalPages} · Tổng {total} yêu cầu
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              className="gap-2 text-slate-500 hover:text-slate-700"
              onClick={() => setPage((prev) => Math.max(0, prev - 1))}
              disabled={isFirstPage || isLoading}
            >
              <ArrowLeft className="h-4 w-4" />
              Trang trước
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="gap-2 text-slate-500 hover:text-slate-700"
              onClick={() => setPage((prev) => prev + 1)}
              disabled={isLastPage || isLoading}
            >
              Trang sau
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <Header />
      <main className="bg-[#fff7ed]">
        <section className="relative overflow-hidden pb-24 pt-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.2),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.28),transparent_65%)]" />
          <div className="relative z-[1]">
            <div className="container mx-auto px-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-2">
                  <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1 text-xs font-semibold text-primary shadow-sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Trung tâm hoàn tiền
                  </p>
                  <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Lịch sử hoàn học phí của bạn</h1>
                  <p className="max-w-2xl text-sm text-slate-600">
                    Theo dõi mọi yêu cầu hoàn học phí đã gửi tới Edufy và cập nhật trạng thái xử lý từ đội ngũ tài chính.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50" asChild>
                    <Link href="/refunds/create">
                      <CircleDollarSign className="h-4 w-4" />
                      Tạo yêu cầu mới
                    </Link>
                  </Button>
                  <Button variant="ghost" className="gap-2 text-primary hover:bg-primary/10" asChild>
                    <Link href={profileHref}>
                      <ArrowLeft className="h-4 w-4" />
                      Về trang hồ sơ
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="mt-12 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="space-y-6">
                  <div className="rounded-[28px] border border-white/40 bg-white/95 p-8 shadow-[0_32px_72px_-32px_rgba(15,23,42,0.18)]">
                    <form className="space-y-6" onSubmit={handleSubmit(handleFilterSubmit)}>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                        <Filter className="h-4 w-4 text-primary" />
                        Bộ lọc nâng cao
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="bankName">Ngân hàng</Label>
                          <Input id="bankName" placeholder="Ví dụ: Vietcombank" {...register("bankName")}
                            aria-invalid={Boolean(errors.bankName)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="accountName">Tên chủ tài khoản</Label>
                          <Input id="accountName" placeholder="Ví dụ: Nguyễn Văn A" {...register("accountName")}
                            aria-invalid={Boolean(errors.accountName)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="accountNumber">Số tài khoản</Label>
                          <Input id="accountNumber" placeholder="Ví dụ: 0123456789" {...register("accountNumber")}
                            aria-invalid={Boolean(errors.accountNumber)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="status">Trạng thái</Label>
                          <Controller
                            control={control}
                            name="status"
                            render={({ field }) => (
                              <StatusDropdown
                                field={field}
                                options={STATUS_FILTER_OPTIONS}
                              />
                            )}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="minAmount">Khoản hoàn tối thiểu (₫)</Label>
                          <Controller
                            control={control}
                            name="minAmount"
                            render={({ field }) => (
                              <Input
                                id="minAmount"
                                inputMode="numeric"
                                placeholder="Ví dụ: 15.000"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(event) => field.onChange(formatAmountDisplay(event.target.value))}
                                aria-invalid={Boolean(errors.minAmount)}
                              />
                            )}
                          />
                          {errors.minAmount ? (
                            <p className="text-xs text-rose-500">{errors.minAmount.message}</p>
                          ) : null}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="maxAmount">Khoản hoàn tối đa (₫)</Label>
                          <Controller
                            control={control}
                            name="maxAmount"
                            render={({ field }) => (
                              <Input
                                id="maxAmount"
                                inputMode="numeric"
                                placeholder="Ví dụ: 120.000"
                                {...field}
                                value={field.value ?? ""}
                                onChange={(event) => field.onChange(formatAmountDisplay(event.target.value))}
                                aria-invalid={Boolean(errors.maxAmount)}
                              />
                            )}
                          />
                          {errors.maxAmount ? (
                            <p className="text-xs text-rose-500">{errors.maxAmount.message}</p>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          className="justify-center gap-2 text-slate-500 hover:text-slate-700"
                          onClick={handleResetFilters}
                          disabled={isSubmitting}
                        >
                          Đặt lại bộ lọc
                        </Button>
                        <Button
                          type="submit"
                          className="gap-2 rounded-2xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-[0_12px_40px_-18px_rgba(249,115,22,0.8)] hover:bg-primary/90 cursor-pointer"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Đang áp dụng…
                            </>
                          ) : (
                            <>
                              <Filter className="h-4 w-4" />
                              Áp dụng bộ lọc
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </div>

                  {renderContent()}
                </div>

                <aside className="space-y-6">
                  <div className="rounded-[28px] border border-white/40 bg-white/95 p-8 shadow-[0_32px_72px_-32px_rgba(15,23,42,0.18)]">
                    <div className="flex items-center gap-3 text-primary">
                      <Sparkles className="h-5 w-5" />
                      <span className="text-sm font-semibold uppercase tracking-[0.3em]">Mẹo nhận hoàn nhanh</span>
                    </div>
                    <ul className="mt-6 space-y-4 text-sm text-slate-600">
                      <li className="flex gap-3">
                        <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
                        <span>Đảm bảo thông tin ngân hàng trùng khớp với người sở hữu tài khoản Edufy.</span>
                      </li>
                      <li className="flex gap-3">
                        <Wallet className="mt-0.5 h-5 w-5 text-orange-500" />
                        <span>Giữ số dư tài khoản ổn định để việc hoàn lại không bị ngân hàng từ chối.</span>
                      </li>
                      <li className="flex gap-3">
                        <Receipt className="mt-0.5 h-5 w-5 text-slate-500" />
                        <span>Ghi rõ lý do hoàn tiền giúp đội ngũ tài chính xác minh nhanh hơn.</span>
                      </li>
                    </ul>
                  </div>
                  <div className="rounded-[28px] border border-primary/20 bg-gradient-to-br from-white via-orange-50 to-white p-8 text-sm text-slate-700 shadow-[0_24px_54px_-24px_rgba(249,115,22,0.35)]">
                    <h3 className="text-lg font-semibold text-slate-900">Bạn cần hỗ trợ thêm?</h3>
                    <p className="mt-2">
                      Liên hệ hotline <a href="tel:19001234" className="font-semibold text-primary">1900 1234</a> hoặc email
                      <a href="mailto:hotro@edufy.vn" className="ml-1 font-semibold text-primary">hotro@edufy.vn</a> để được tư vấn.
                    </p>
                    <Button
                      className="mt-6 w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                      asChild
                    >
                      <Link href="/refunds/create">
                        <CircleDollarSign className="h-4 w-4" />
                        Gửi yêu cầu hoàn tiền mới
                      </Link>
                    </Button>
                  </div>
                </aside>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <RefundDetailModal
        open={Boolean(detailTarget)}
        summary={detailTarget}
        detail={refundDetail ?? null}
        isLoading={isDetailLoading}
        error={detailError}
        onClose={handleCloseDetailModal}
        onRetry={refetchDetail}
      />
    </>
  )
}

export default StudentRefundsPage
