"use client"

import { useMemo, useState } from "react"
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react"
import Link from "next/link"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { format, parseISO } from "date-fns"
import { vi } from "date-fns/locale"
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Filter,
  Loader2,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Wallet,
  X,
} from "lucide-react"

import Header from "@/src/component/Header"
import Footer from "@/src/component/Footer"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import FilterSelect, { type FilterSelectOption } from "@/src/component/ui/FilterSelect"
import { useAuth } from "@/src/hook/useAuth"
import orderService from "@/src/service/order"
import { SESSION_STATUS_LABELS, getSessionStatusLabel } from "@/src/constant/session"
import type { OrderItem, OrderItemDetail, OrderListResult, OrderStatus } from "@/src/type/order"
import type { SessionStatus } from "@/src/type/session"
import { formatVndInput, parseVndInputToNumber } from "@/src/util/currency"

const PAGE_SIZE = 10

const STATUS_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "CREATED", label: "Vừa tạo" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "PROCESSING", label: "Đang xử lý" },
  { value: "COMPLETED", label: "Hoàn tất" },
  { value: "CANCELLED", label: "Đã hủy" },
  { value: "FAILED", label: "Thất bại" },
  { value: "REFUNDED", label: "Đã hoàn tiền" },
]

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  CREATED: {
    label: "Vừa tạo",
    className: "bg-slate-100 text-slate-600 border border-slate-200",
  },
  PENDING: {
    label: "Chờ xử lý",
    className: "bg-amber-100 text-amber-700 border border-amber-200",
  },
  PROCESSING: {
    label: "Đang xử lý",
    className: "bg-blue-100 text-blue-700 border border-blue-200",
  },
  COMPLETED: {
    label: "Hoàn tất",
    className: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  },
  FAILED: {
    label: "Thất bại",
    className: "bg-rose-100 text-rose-600 border border-rose-200",
  },
  CANCELLED: {
    label: "Đã hủy",
    className: "bg-slate-200 text-slate-600 border border-slate-300",
  },
  REFUNDED: {
    label: "Đã hoàn tiền",
    className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  },
}

const createDefaultForm = () => ({
  sessionId: "",
  status: "all" as "all" | OrderStatus,
  minPrice: "",
  maxPrice: "",
  createdFrom: "",
  createdTo: "",
})

type FilterFormState = ReturnType<typeof createDefaultForm>

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value)

const formatDateTime = (value: string | null | undefined, pattern = "dd/MM/yyyy HH:mm") => {
  if (!value) {
    return "Không có dữ liệu"
  }
  const trimmed = value.trim()
  if (!trimmed) {
    return "Không có dữ liệu"
  }
  try {
    if (/^\d{2}:\d{2}(?::\d{2})?$/.test(trimmed)) {
      const normalized = trimmed.length === 5 ? `${trimmed}:00` : trimmed
      const parsedTime = parseISO(`1970-01-01T${normalized}`)
      return format(parsedTime, pattern, { locale: vi })
    }

    const parsed = parseISO(trimmed)
    return format(parsed, pattern, { locale: vi })
  } catch (error) {
    return trimmed
  }
}

const normalizeStatusValue = (status: string | null | undefined) => {
  if (!status) {
    return null
  }
  const trimmed = status.trim()
  if (!trimmed || trimmed.toLowerCase() === "null") {
    return null
  }
  return trimmed.toUpperCase()
}

const formatOrderStatus = (status: string | null | undefined) => {
  const normalizedStatus = normalizeStatusValue(status)
  if (!normalizedStatus) {
    return {
      label: "Đã hủy buổi học",
      className: "bg-rose-100 text-rose-600 border border-rose-200",
    }
  }
  return (
    STATUS_BADGE[normalizedStatus] ?? {
      label: normalizedStatus,
      className: "bg-slate-100 text-slate-600 border border-slate-200",
    }
  )
}

type OrderDetailModalProps = {
  open: boolean
  summary: OrderItem | null
  detail: OrderItemDetail | null
  isLoading: boolean
  error: Error | null
  onClose: () => void
  onRetry: () => void
}

const OrderDetailModal = ({ open, summary, detail, isLoading, error, onClose, onRetry }: OrderDetailModalProps) => {
  if (!open || !summary) {
    return null
  }

  const merged = detail ?? summary
  const statusInfo = formatOrderStatus(merged.status)
  const detailHasLearnerBooked = merged.status === "FAILED"
  const sessionStatusLabel = (() => {
    if (detailHasLearnerBooked) {
      return "Đã có học viên đặt"
    }
    const normalized = normalizeStatusValue(merged.sessionStatus)
    if (!normalized) {
      return getSessionStatusLabel(null)
    }
    if (Object.prototype.hasOwnProperty.call(SESSION_STATUS_LABELS, normalized)) {
      return getSessionStatusLabel(normalized as SessionStatus)
    }
    return normalized
  })()

  return (
    <div className="fixed inset-0 z-[1500] flex items-center justify-center bg-slate-950/70 px-4 py-10 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl overflow-hidden rounded-[32px] border border-white/30 bg-white/95 shadow-[0_40px_120px_-32px_rgba(15,23,42,0.65)]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-48 w-48 rounded-full bg-orange-200/40 blur-3xl" />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-6 top-6 z-[2] rounded-full bg-white/80 p-2 text-slate-500 shadow hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer"
        >
          <X className="h-5 w-5" />
          <span className="sr-only">Đóng</span>
        </button>
        <div className="relative z-[1] space-y-8 p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 pr-16">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary/70">Chi tiết đơn hàng</p>
              <h2 className="text-2xl font-bold text-slate-900">Thông tin thanh toán</h2>
              <p className="text-sm text-slate-500">Thông tin thanh toán và buổi học gắn với đơn hàng này.</p>
            </div>
            <span className={`rounded-full px-4 py-1 text-xs font-semibold ${statusInfo.className}`}>
              {statusInfo.label}
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-inner">
                <div className="flex items-center gap-3 text-slate-500">
                  <Wallet className="h-5 w-5 text-primary" />
                  <span className="text-sm font-semibold text-slate-800">Thanh toán</span>
                </div>
                <p className="mt-4 text-3xl font-black text-slate-900">{formatCurrency(merged.price)}</p>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
                    <p className="text-xs text-slate-400">Ngày tạo</p>
                    <p className="mt-1 font-semibold text-slate-800">{formatDateTime(merged.createdDate)}</p>
                  </div>
                  <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-slate-700">
                    <p className="text-xs font-semibold text-primary/70">Thông báo</p>
                    <p className="mt-1 leading-relaxed">
                      Chi tiết mã đơn đã được gửi về email đăng ký. Kiểm tra hộp thư để đối soát khi cần.
                    </p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl border border-orange-200/70 bg-gradient-to-r from-orange-50 via-white to-orange-50 px-4 py-3 text-sm text-slate-700">
                  <p className="text-xs font-semibold text-orange-400">Trạng thái xử lý</p>
                  <p className="mt-1 leading-relaxed">{statusInfo.label}</p>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200/70 bg-slate-50/90 p-6">
                <p className="text-sm text-slate-600">
                  Mọi mã định danh đã được ẩn để bảo mật. Vui lòng xem hóa đơn tại email nếu cần đối soát.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-6 shadow-inner">
                <div className="flex items-center gap-3 text-slate-500">
                  <CalendarClock className="h-5 w-5 text-primary" />
                  <span className="text-sm font-semibold text-slate-800">Buổi học liên kết</span>
                </div>
                {merged.sessionId ? (
                  <div className="mt-4 space-y-3 text-sm text-slate-600">
                    <div>
                      <p className="text-xs text-slate-400">Tên buổi</p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{merged.sessionName}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-400">Ngày học</p>
                        <p className="mt-1 font-semibold text-slate-800">{formatDateTime(merged.sessionDate, "dd/MM/yyyy")}</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-400">Khung giờ</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {formatDateTime(merged.sessionStartHour, "HH:mm")} - {formatDateTime(merged.sessionEndHour, "HH:mm")}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      <p className="text-xs text-slate-400">Trạng thái buổi</p>
                      <p
                        className={`mt-1 font-semibold ${detailHasLearnerBooked ? "text-primary" : "text-slate-800"}`}
                      >
                        {sessionStatusLabel}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">Đơn hàng này không đính kèm buổi học.</p>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200/70 bg-slate-50/90 p-6 text-sm text-slate-600">
                <p>
                  Nếu cần hỗ trợ thêm về đơn hàng, vui lòng liên hệ hotline <a className="font-semibold text-primary" href="tel:19001234">1900 1234</a> hoặc email
                  <a className="ml-1 font-semibold text-primary" href="mailto:hotro@edufy.vn">hotro@edufy.vn</a>.
                </p>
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
    </div>
  )
}

const normalizeDateTimeInput = (value: string) => {
  if (!value) {
    return null
  }
  try {
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) {
      return null
    }
    return parsed.toISOString()
  } catch (error) {
    return null
  }
}

const parsePriceInput = (value: string): number | null => {
  return parseVndInputToNumber(value)
}

const OrdersPage = () => {
  const { isAuthenticated } = useAuth()
  const [page, setPage] = useState(1)
  const [formState, setFormState] = useState<FilterFormState>(() => createDefaultForm())
  const [appliedFilters, setAppliedFilters] = useState<FilterFormState>(() => createDefaultForm())
  const [detailTarget, setDetailTarget] = useState<OrderItem | null>(null)

  const priceError = useMemo(() => {
    const minValue = parsePriceInput(formState.minPrice)
    const maxValue = parsePriceInput(formState.maxPrice)
    if (minValue != null && maxValue != null && minValue > maxValue) {
      return "Giá tối thiểu không được lớn hơn giá tối đa"
    }
    return ""
  }, [formState.minPrice, formState.maxPrice])

  const queryFilters = useMemo(() => {
    return {
      sessionId: appliedFilters.sessionId.trim() ? appliedFilters.sessionId.trim() : null,
      status: appliedFilters.status !== "all" ? appliedFilters.status : null,
      minPrice: parsePriceInput(appliedFilters.minPrice),
      maxPrice: parsePriceInput(appliedFilters.maxPrice),
      createdFrom: normalizeDateTimeInput(appliedFilters.createdFrom),
      createdTo: normalizeDateTimeInput(appliedFilters.createdTo),
    }
  }, [appliedFilters])

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery<OrderListResult>({
    queryKey: ["orders", page, queryFilters],
    queryFn: () =>
      orderService.getOrderItems({
        page: page - 1,
        size: PAGE_SIZE,
        filters: queryFilters,
      }),
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  })

  const selectedOrderItemId = detailTarget?.id ?? null

  const {
    data: orderDetail,
    isLoading: isDetailLoading,
    error: detailQueryError,
    refetch: refetchOrderDetail,
  } = useQuery<OrderItemDetail>({
    queryKey: ["order-item-detail", selectedOrderItemId],
    queryFn: () => {
      if (!selectedOrderItemId) {
        throw new Error("Thiếu mã mục đơn hàng.")
      }
      return orderService.getOrderItemDetail(selectedOrderItemId)
    },
    enabled: Boolean(selectedOrderItemId),
    staleTime: 0,
    gcTime: 0,
    retry: 1,
  })

  const orders = data?.data ?? []
  const total = data?.metadata.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const hasActiveFilters = useMemo(() => {
    return Object.values(appliedFilters).some((value) => value && value !== "all")
  }, [appliedFilters])

  const handleInputChange = (field: keyof FilterFormState) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const rawValue = event.target.value
    const value = field === "minPrice" || field === "maxPrice"
      ? formatVndInput(rawValue)
      : rawValue
    setFormState((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleApplyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (priceError) {
      return
    }
    setAppliedFilters({ ...formState })
    setPage(1)
  }

  const handleResetFilters = () => {
    const defaults = createDefaultForm()
    setFormState(defaults)
    setAppliedFilters({ ...defaults })
    setPage(1)
  }

  const handleGoPrev = () => {
    setPage((current) => Math.max(1, current - 1))
  }

  const handleGoNext = () => {
    setPage((current) => (current < totalPages ? current + 1 : current))
  }

  const renderSubtitle = () => {
    if (!isAuthenticated) {
      return "Đăng nhập để theo dõi các đơn hàng đã thanh toán và lịch sử học phí của bạn."
    }
    if (hasActiveFilters) {
      return "Danh sách bên dưới đã được lọc theo điều kiện bạn chọn."
    }
    return "Theo dõi mọi giao dịch học phí của bạn tại Edufy trong một nơi duy nhất."
  }

  const handleOpenDetailModal = (order: OrderItem) => {
    setDetailTarget(order)
  }

  const handleCloseDetailModal = () => {
    setDetailTarget(null)
  }

  const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>, order: OrderItem) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      handleOpenDetailModal(order)
    }
  }

  const detailError = detailQueryError instanceof Error ? detailQueryError : null

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-white/85 p-10 text-center">
          <h2 className="text-xl font-semibold text-slate-900">Bạn cần đăng nhập để xem đơn hàng</h2>
          <p className="mt-3 text-sm text-slate-600">
            Hãy đăng nhập bằng tài khoản học viên để hệ thống hiển thị lịch sử thanh toán của bạn.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/">Đăng nhập ngay</Link>
            </Button>
            <Button asChild variant="outline" className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50">
              <Link href="/register">Tạo tài khoản mới</Link>
            </Button>
          </div>
        </div>
      )
    }

    if (isLoading) {
      return (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-3xl border border-orange-100 bg-white/90 p-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-600">Đang tải danh sách đơn hàng, vui lòng chờ trong giây lát…</p>
        </div>
      )
    }

    if (isError) {
      const message = error instanceof Error ? error.message : "Không thể tải danh sách đơn hàng."
      return (
        <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-10 text-center text-rose-700">
          <h3 className="text-lg font-semibold">Đã xảy ra lỗi khi tải dữ liệu</h3>
          <p className="mt-2 text-sm">{message}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-6 gap-2 border-rose-300 text-rose-600 hover:border-rose-400 hover:bg-rose-100"
            onClick={() => refetch()}
          >
            <RefreshCw className="h-4 w-4" />
            Thử tải lại
          </Button>
        </div>
      )
    }

    if (orders.length === 0) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-orange-50/60 p-10 text-center">
          <h3 className="text-base font-semibold text-slate-800">Chưa có đơn hàng nào phù hợp</h3>
          <p className="mt-2 text-sm text-slate-600">
            Hãy điều chỉnh bộ lọc hoặc đặt buổi học mới để đơn hàng xuất hiện tại đây.
          </p>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-500">
            Tìm thấy
            <span className="mx-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-600 shadow-sm">
              {total} đơn hàng
            </span>
            với bộ lọc hiện tại.
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
          >
            <RefreshCw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            Làm mới
          </Button>
        </div>

        <div className="space-y-4">
          {orders.map((order) => {
            const normalizedSessionStatus = normalizeStatusValue(order.sessionStatus)
            const status = formatOrderStatus(normalizedSessionStatus === null ? null : order.status)
            const hasLearnerBooked = order.status === "FAILED"
            const sessionStatusLabel = hasLearnerBooked
              ? "Đã có học viên đặt"
              : (normalizedSessionStatus &&
                  Object.prototype.hasOwnProperty.call(SESSION_STATUS_LABELS, normalizedSessionStatus)
                    ? getSessionStatusLabel(normalizedSessionStatus as SessionStatus)
                    : getSessionStatusLabel(null))
            const orderCode = (order.orderId || order.id || "").slice(0, 8) || "---"
            return (
              <div
                key={order.id}
                className="group relative overflow-hidden rounded-3xl border border-orange-200 bg-white/95 p-6 shadow-sm transition hover:border-orange-300 hover:shadow-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                role="button"
                tabIndex={0}
                onClick={() => handleOpenDetailModal(order)}
                onKeyDown={(event) => handleCardKeyDown(event, order)}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="inline-flex items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-orange-500">
                      <Receipt className="h-3 w-3" />
                      Mã đơn {orderCode}
                    </p>
                    <h3 className="mt-3 text-lg font-semibold text-slate-900">{order.sessionName}</h3>
                    <p className="mt-1 text-sm text-slate-500">Ngày tạo: {formatDateTime(order.createdDate)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}>
                    {status.label}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-white/70 bg-white p-4 shadow-inner">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                      <Tag className="h-4 w-4" />
                      Thông tin buổi học
                    </p>
                    <p className="mt-3 text-sm text-slate-600">Ngày học: {formatDateTime(order.sessionDate, "dd/MM/yyyy")}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Thời gian: {formatDateTime(order.sessionStartHour, "HH:mm")} - {formatDateTime(order.sessionEndHour, "HH:mm")}
                    </p>
                    {!hasLearnerBooked ? (
                      <p className="mt-1 text-sm text-slate-500">
                        Trạng thái buổi: {sessionStatusLabel}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm font-semibold text-primary">
                        {sessionStatusLabel}
                      </p>
                    )}
                  </div>
                  <div className="rounded-2xl border border-white/70 bg-white p-4 shadow-inner">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-600">
                      <Wallet className="h-4 w-4" />
                      Giá trị thanh toán
                    </p>
                    <p className="mt-3 text-lg font-bold text-emerald-600">{formatCurrency(order.price)}</p>
                    <p className="mt-1 text-xs text-slate-500">Đã bao gồm mọi khoản phí và thuế hiện hành.</p>
                  </div>
                </div>
                <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary transition group-hover:gap-3">
                  Xem chi tiết
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-orange-100 bg-white/95 p-4 text-sm text-slate-600 shadow-sm">
          <span>
            Trang {page} / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={handleGoPrev}
              disabled={page === 1}
            >
              Trước
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={handleGoNext}
              disabled={page >= totalPages}
            >
              Tiếp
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
        <section className="relative overflow-hidden pb-16 pt-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.18),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.22),transparent_65%)]" />
          <div className="relative z-[1]">
            <div className="container mx-auto px-6">
              <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl border border-white/50 bg-white/85 p-10 shadow-[0_32px_64px_-32px_rgba(247,148,29,0.45)] backdrop-blur-xl">
                <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
                  <div className="text-center lg:text-left">
                    <p className="inline-flex items-center justify-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-orange-500">
                      <Sparkles className="h-3 w-3" />
                      Edufy Orders
                    </p>
                    <h1 className="mt-4 text-4xl font-black text-slate-900 sm:text-5xl">Đơn hàng của tôi</h1>
                    <p className="mt-4 text-base text-slate-600">{renderSubtitle()}</p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                      <Button
                        type="button"
                        variant="outline"
                        className="border-transparent bg-orange-100/70 text-orange-600 shadow-inner hover:border-orange-200 hover:bg-orange-100"
                        onClick={() => {
                          const section = document.getElementById("order-filters")
                          section?.scrollIntoView({ behavior: "smooth" })
                        }}
                      >
                        Bắt đầu lọc đơn hàng
                      </Button>
                      <Button
                        type="button"
                        className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                        onClick={() => refetch()}
                        disabled={isFetching}
                      >
                        <RefreshCw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                        Làm mới dữ liệu
                      </Button>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -top-10 right-6 h-24 w-24 rounded-full bg-orange-200/40 blur-3xl" aria-hidden="true" />
                    <div className="relative space-y-4 rounded-3xl bg-gradient-to-br from-orange-50 via-white to-orange-100 p-6 shadow-[0_28px_56px_-36px_rgba(248,113,31,0.45)]">
                      <h2 className="text-lg font-semibold text-slate-900">Ảnh chụp giao dịch</h2>
                      <p className="text-sm text-slate-500">
                        Thống kê nhanh các đơn hàng gần đây giúp bạn chủ động quản lý học phí.
                      </p>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="rounded-2xl bg-white/80 p-4 shadow-sm">
                          <p className="text-xs text-muted-foreground">Tổng đơn hàng</p>
                          <p className="mt-2 text-2xl font-bold text-primary">{total}</p>
                        </div>
                        <div className="rounded-2xl bg-white/80 p-4 shadow-sm">
                          <p className="text-xs text-muted-foreground">Đã hoàn tất</p>
                          <p className="mt-2 text-2xl font-bold text-emerald-600">
                            {orders.filter((item) => item.status?.toUpperCase() === "COMPLETED").length}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="order-filters" className="relative z-[1] -mt-10 pb-24">
          <div className="container mx-auto px-6">
            <div className="mx-auto max-w-6xl rounded-3xl border border-white/60 bg-white/95 p-8 shadow-[0_26px_60px_-30px_rgba(17,24,39,0.18)] backdrop-blur-lg">
              <form className="grid gap-5 lg:grid-cols-4" onSubmit={handleApplyFilters}>
                <div className="space-y-2">
                  <Label htmlFor="order-session-id">Mã buổi học</Label>
                  <Input
                    id="order-session-id"
                    placeholder="Nhập mã buổi học"
                    value={formState.sessionId}
                    onChange={handleInputChange("sessionId")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="order-status">Trạng thái</Label>
                  <FilterSelect
                    id="order-status"
                    value={formState.status}
                    options={STATUS_OPTIONS}
                    onChange={(value) =>
                      setFormState((prev) => ({ ...prev, status: value as "all" | OrderStatus }))
                    }
                    placeholder="Tất cả trạng thái"
                    icon={<Filter className="h-4 w-4 text-primary" />}
                  />

                </div>
                <div className="space-y-2">
                  <Label htmlFor="order-min-price">Giá tối thiểu</Label>
                  <Input
                    id="order-min-price"
                    inputMode="numeric"
                    placeholder="Ví dụ: 150.000"
                    value={formState.minPrice}
                    onChange={handleInputChange("minPrice")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="order-max-price">Giá tối đa</Label>
                  <Input
                    id="order-max-price"
                    inputMode="numeric"
                    placeholder="Ví dụ: 450.000"
                    value={formState.maxPrice}
                    onChange={handleInputChange("maxPrice")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="order-created-from">Ngày tạo từ</Label>
                  <Input
                    id="order-created-from"
                    type="datetime-local"
                    value={formState.createdFrom}
                    onChange={handleInputChange("createdFrom")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="order-created-to">Ngày tạo đến</Label>
                  <Input
                    id="order-created-to"
                    type="datetime-local"
                    value={formState.createdTo}
                    onChange={handleInputChange("createdTo")}
                  />
                </div>
                <div className="lg:col-span-4">
                  {priceError ? <p className="text-xs text-rose-500">{priceError}</p> : null}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3 lg:col-span-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2 border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    onClick={handleResetFilters}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Đặt lại
                  </Button>
                  <Button
                    type="submit"
                    className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                  >
                    <Search className="h-4 w-4" />
                    Áp dụng bộ lọc
                  </Button>
                </div>
              </form>
            </div>

            <div className="mt-10">
              {renderContent()}
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <OrderDetailModal
        open={Boolean(detailTarget)}
        summary={detailTarget}
        detail={orderDetail ?? null}
        isLoading={isDetailLoading}
        error={detailError}
        onClose={handleCloseDetailModal}
        onRetry={refetchOrderDetail}
      />
    </>
  )
}

export default OrdersPage
