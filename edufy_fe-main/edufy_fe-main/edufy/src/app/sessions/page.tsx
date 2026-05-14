"use client"

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react"
import Link from "next/link"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Clock3,
  Filter,
  GraduationCap,
  Loader2,
  RefreshCw,
  Search,
  XCircle,
  Sparkles,
  ShieldCheck,
  QrCode,
  Wallet,
  X,
} from "lucide-react"
import { toast } from "sonner"

import Footer from "@/src/component/Footer"
import Header from "@/src/component/Header"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import FilterSelect, { type FilterSelectOption } from "@/src/component/ui/FilterSelect"
import {
  SESSION_STATUS_ORDER,
  getSessionStatusBadgeClass,
  getSessionStatusLabel,
} from "@/src/constant/session"
import { useAuth } from "@/src/hook/useAuth"
import sessionService, { type QrCodeResponse, type SessionFilters } from "@/src/service/session"
import subjectService from "@/src/service/subject"
import type { SessionListResult, SessionStatus } from "@/src/type/session"
import type { Subject } from "@/src/type/subject"
import { formatSessionDate, formatSessionHour, formatSessionPrice } from "@/src/util/session"
import { formatVndInput, parseVndInputToNumber } from "@/src/util/currency"

const PAGE_SIZE = 10

const createDefaultFormState = () => ({
  name: "",
  status: "all",
  subjectId: "all",
  startDate: "",
  endDate: "",
  startHour: "",
  endHour: "",
  minPrice: "",
  maxPrice: "",
})

const parsePriceInput = (value: string): number | null => {
  return parseVndInputToNumber(value)
}

type FilterOption = FilterSelectOption

const STATUS_FILTER_OPTIONS: FilterOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  ...SESSION_STATUS_ORDER.map((status) => ({
    value: status,
    label: getSessionStatusLabel(status),
  })),
]

type FilterFormState = ReturnType<typeof createDefaultFormState>

const getDisplayStatusLabel = (status: SessionStatus | null | undefined) => {
  if (!status || status === "CANCELLED") {
    return "Đã huỷ"
  }
  return getSessionStatusLabel(status)
}

const StudentSessionsPage = () => {
  const { user, isAuthenticated } = useAuth()
  const accountId = user?.id ?? null
  const normalizedRole = user?.role?.toLowerCase()
  const roleCollection = Array.isArray(user?.roles)
    ? user.roles.map((role) => (typeof role === "string" ? role.toLowerCase() : ""))
    : []
  const isStudent = normalizedRole === "student" || roleCollection.some((role) => role.includes("student"))

  const resolvedAccountId = isAuthenticated && isStudent ? accountId : null

  const [formState, setFormState] = useState<FilterFormState>(() => createDefaultFormState())
  const [appliedFilters, setAppliedFilters] = useState<FilterFormState>(() => createDefaultFormState())
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()
  const [qrModalState, setQrModalState] = useState<{ open: boolean; qr: QrCodeResponse | null }>({
    open: false,
    qr: null,
  })
  const [qrCountdown, setQrCountdown] = useState(0)

  useEffect(() => {
    if (!qrModalState.open || !qrModalState.qr) {
      setQrCountdown(0)
      return
    }
    setQrCountdown(Math.max(0, Math.round(qrModalState.qr.expiresIn ?? 0)))
    const timer = window.setInterval(() => {
      setQrCountdown((previous) => (previous > 0 ? previous - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [qrModalState.open, qrModalState.qr?.code])

  const {
    data: subjects = [],
    isLoading: isLoadingSubjects,
    isError: isErrorSubjects,
  } = useQuery<Subject[]>({
    queryKey: ["subjects", "student"],
    queryFn: () => subjectService.getSubjects(),
    staleTime: 5 * 60 * 1000,
  })

  const priceError = useMemo(() => {
    const minValue = parsePriceInput(formState.minPrice)
    const maxValue = parsePriceInput(formState.maxPrice)
    if (minValue != null && maxValue != null && minValue > maxValue) {
      return "Giá tối thiểu không được lớn hơn giá tối đa"
    }
    return ""
  }, [formState.minPrice, formState.maxPrice])

  const queryFilters = useMemo<SessionFilters>(() => {
    const minPrice = parsePriceInput(appliedFilters.minPrice)
    const maxPrice = parsePriceInput(appliedFilters.maxPrice)

    return {
      name: appliedFilters.name.trim() || null,
      status: appliedFilters.status !== "all" ? (appliedFilters.status as SessionStatus) : null,
      subjectId: appliedFilters.subjectId !== "all" ? appliedFilters.subjectId : null,
      startDate: appliedFilters.startDate || null,
      endDate: appliedFilters.endDate || null,
      startHour: appliedFilters.startHour || null,
      endHour: appliedFilters.endHour || null,
      minPrice: minPrice,
      maxPrice: maxPrice,
    }
  }, [appliedFilters])

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery<SessionListResult>({
    queryKey: [
      "student-sessions",
      resolvedAccountId,
      page,
      queryFilters,
    ],
    queryFn: () => {
      if (!resolvedAccountId) {
        throw new Error("Không tìm thấy mã tài khoản.")
      }
      return sessionService.getSessions("student", {
        page: page - 1,
        size: PAGE_SIZE,
        filters: queryFilters,
      })
    },
    enabled: Boolean(resolvedAccountId),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  })

  const sessions = data?.data ?? []
  const total = data?.metadata.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const bookSessionMutation = useMutation({
    mutationFn: (sessionIds: string[]) => sessionService.bookSession({ sessionIds }),
    onSuccess: (qr) => {
      setQrModalState({ open: true, qr })
      toast.success("Đã giữ chỗ thành công", {
        description: "Vui lòng quét mã QR để hoàn tất thanh toán trong 1 phút.",
      })
      void refetch()
    },
    onError: (mutationError) => {
      const message =
        mutationError instanceof Error ? mutationError.message : "Không thể đặt buổi học. Vui lòng thử lại."
      toast.error("Đặt buổi học thất bại", {
        description: message,
      })
    },
  })

  const cancelBookingMutation = useMutation({
    mutationFn: (sessionId: string) => sessionService.cancelStudentSession(sessionId),
    onSuccess: (_, sessionId) => {
      toast.success("Đã huỷ buổi học", {
        description: "Bạn có thể đặt lại buổi học khác trong lịch.",
      })
      void refetch()
      void queryClient.invalidateQueries({ queryKey: ["student-session-detail", sessionId] })
    },
    onError: (mutationError) => {
      const message =
        mutationError instanceof Error ? mutationError.message : "Không thể huỷ buổi học. Vui lòng thử lại."
      toast.error("Huỷ buổi học thất bại", {
        description: message,
      })
    },
  })

  const subjectFilterOptions = useMemo<FilterOption[]>(() => {
    return [
      { value: "all", label: "Tất cả môn học" },
      ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
    ]
  }, [subjects])

  const subjectLabelMap = useMemo(() => {
    return subjects.reduce<Record<string, string>>((acc, subject) => {
      acc[subject.id] = subject.name
      return acc
    }, {})
  }, [subjects])

  const selectedStatusHelper = useMemo(() => {
    if (formState.status === "all") {
      return "Đang xem tất cả trạng thái buổi học"
    }
    const label = STATUS_FILTER_OPTIONS.find((option) => option.value === formState.status)?.label
    return label ? `Đang lọc: ${label}` : "Trạng thái không xác định"
  }, [formState.status])

  const selectedSubjectHelper = useMemo(() => {
    if (formState.subjectId === "all") {
      return "Đang xem tất cả môn học"
    }
    const label = subjectLabelMap[formState.subjectId]
    return label ? `Đang lọc: ${label}` : "Môn học không xác định"
  }, [formState.subjectId, subjectLabelMap])

  const hasActiveFilters = useMemo(() => {
    return Object.values(appliedFilters).some((value) => value !== "" && value !== "all")
  }, [appliedFilters])

  const handleApplyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (priceError) {
      return
    }
    setAppliedFilters(formState)
    setPage(1)
  }

  const handleResetFilters = () => {
    const defaults = createDefaultFormState()
    setFormState(defaults)
    setAppliedFilters(defaults)
    setPage(1)
  }

  const handleGoPrev = () => {
    setPage((current) => Math.max(1, current - 1))
  }

  const handleGoNext = () => {
    setPage((current) => (current < totalPages ? current + 1 : current))
  }

  const isSessionAvailable = (_status: SessionStatus | null | undefined) => false
  const canSessionBeCancelled = (status: SessionStatus | null | undefined) =>
    status === "PENDING" || status === "CONFIRMED"
  const isSessionHolding = (status: SessionStatus | null | undefined) => status === "HOLDING"

  const handleBookButtonClick = (event: MouseEvent<HTMLButtonElement>, sessionId: string) => {
    event.preventDefault()
    event.stopPropagation()
    bookSessionMutation.mutate([sessionId])
  }

  const handleCancelButtonClick = (event: MouseEvent<HTMLButtonElement>, sessionId: string) => {
    event.preventDefault()
    event.stopPropagation()
    cancelBookingMutation.mutate(sessionId)
  }

  const closeQrModal = () => {
    setQrModalState({ open: false, qr: null })
  }

  const renderContent = () => {
    if (!resolvedAccountId) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-white/80 p-10 text-center">
          <h3 className="text-lg font-semibold text-slate-800">Bạn cần đăng nhập để xem lịch học</h3>
          <p className="mt-2 text-sm text-slate-500">
            Hãy đăng nhập bằng tài khoản học viên để chúng tôi đồng bộ các buổi học đã đặt cho bạn.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/">Đăng nhập ngay</Link>
            </Button>
          </div>
        </div>
      )
    }

    if (isLoading) {
      return (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-3xl border border-orange-100 bg-white/90 p-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-600">Đang tải danh sách buổi học, vui lòng chờ trong giây lát…</p>
        </div>
      )
    }

    if (isError) {
      const message = error instanceof Error ? error.message : "Không thể tải danh sách buổi học."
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

    if (sessions.length === 0) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-orange-50/60 p-10 text-center">
          <h3 className="text-base font-semibold text-slate-800">Chưa có buổi học phù hợp với bộ lọc</h3>
          <p className="mt-2 text-sm text-slate-600">
            Hãy thay đổi bộ lọc hoặc đặt lịch với gia sư để các buổi học hiển thị tại đây.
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
              {total} buổi học
            </span>
            theo yêu cầu của bạn.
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

        <div className="grid gap-4 md:grid-cols-2">
          {sessions.map((session) => {
            const holding = isSessionHolding(session.status)
            const cancellable = canSessionBeCancelled(session.status)
            const isBookingThisSession =
              Array.isArray(bookSessionMutation.variables) &&
              bookSessionMutation.variables.includes(session.id)
            const isCancellingThisSession = cancelBookingMutation.variables === session.id
            return (
              <div
                key={session.id}
                className="group flex h-full flex-col rounded-3xl border border-orange-100 bg-white/95 p-6 shadow-sm transition hover:border-orange-200 hover:shadow-lg focus-within:ring-2 focus-within:ring-orange-300"
              >
                <Link href={`/sessions/${session.id}`} className="block focus:outline-none">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-orange-500 transition group-hover:text-orange-600">
                        {session.subjectName}
                      </p>
                      <h3 className="text-lg font-semibold text-slate-900 transition group-hover:text-primary">
                        {session.name}
                      </h3>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getSessionStatusBadgeClass(session.status)}`}
                    >
                      {getDisplayStatusLabel(session.status)}
                    </span>
                  </div>

                  <dl className="mt-5 space-y-3 text-sm text-slate-600">
                    <div className="flex items-center gap-3 rounded-2xl bg-orange-50/60 p-3">
                      <CalendarClock className="h-5 w-5 text-orange-500" />
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-orange-500">Ngày học</dt>
                        <dd className="font-medium text-slate-800">{formatSessionDate(session.date)}</dd>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 p-3">
                      <Clock3 className="h-5 w-5 text-slate-600" />
                      <div className="flex items-center gap-2 font-medium text-slate-800">
                        <span>{formatSessionHour(session.startHour)}</span>
                        <span className="text-xs text-slate-400">→</span>
                        <span>{formatSessionHour(session.endHour)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-inner">
                      <Wallet className="h-5 w-5 text-emerald-500" />
                      <div className="font-semibold text-emerald-600">{formatSessionPrice(session.price)}</div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-inner">
                      <GraduationCap className="h-5 w-5 text-primary" />
                      <div className="text-sm text-slate-700">{session.subjectName}</div>
                    </div>
                  </dl>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-orange-500">
                    Xem chi tiết
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </Link>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {holding ? (
                    <div className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                      <ShieldCheck className="h-4 w-4" />
                      Đang giữ chỗ
                    </div>
                  ) : null}

                  <Button asChild type="button" variant="ghost" className="gap-2 text-slate-500 hover:text-primary">
                    <Link href={`/sessions/${session.id}`}>
                      <CalendarClock className="h-4 w-4" />
                      Chi tiết
                    </Link>
                  </Button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-orange-100 bg-white/95 p-4 shadow-sm">
          <div className="text-sm text-slate-600">
            Trang {page} / {totalPages}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={handleGoPrev}
              disabled={page === 1}
            >
              <ArrowLeft className="h-4 w-4" />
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
        <section className="relative overflow-hidden pb-16 pt-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.18),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.22),transparent_65%)]" />
          <div className="relative z-[1]">
            <div className="container mx-auto px-6">
              <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl border border-white/50 bg-white/85 p-10 shadow-[0_32px_64px_-32px_rgba(247,148,29,0.45)] backdrop-blur-xl">
                <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
                  <div className="text-center lg:text-left">
                    <p className="inline-flex items-center justify-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-orange-500">
                      <Sparkles className="h-3 w-3" />
                      Edufy Student
                    </p>
                    <h1 className="mt-4 text-4xl font-black text-slate-900 sm:text-5xl">Buổi học của tôi</h1>
                    <p className="mt-4 text-base text-slate-600">
                      Trung tâm quản lý lịch học dành riêng cho học viên Edufy: theo dõi buổi sắp tới, kiểm tra thanh toán và chủ động điều chỉnh thời gian chỉ với vài cú click.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                      <Button
                        asChild
                        className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        <Link href="/tutor">
                          Khám phá thêm gia sư
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="border-transparent bg-orange-100/70 text-orange-600 shadow-inner hover:border-orange-200 hover:bg-orange-100"
                        onClick={() => {
                          const filterSection = document.getElementById("session-filter")
                          filterSection?.scrollIntoView({ behavior: "smooth" })
                        }}
                      >
                        Bắt đầu lọc lịch học
                      </Button>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -top-10 right-6 h-24 w-24 rounded-full bg-orange-200/40 blur-3xl" aria-hidden="true" />
                    <div className="relative space-y-4 rounded-3xl bg-gradient-to-br from-orange-50 via-white to-orange-100 p-6 shadow-[0_28px_56px_-36px_rgba(248,113,31,0.45)]">
                      <h2 className="text-lg font-semibold text-slate-900">Bảng điều phối nhanh</h2>
                      <p className="text-sm text-slate-500">
                        Nắm bắt toàn cảnh buổi học của bạn với các chỉ báo trực quan cập nhật theo thời gian thực.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                          <CalendarClock className="h-5 w-5 text-orange-500" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-orange-400">Buổi sắp diễn ra</p>
                            <p className="text-sm font-semibold text-slate-800">Kiểm tra thời gian và chuẩn bị tài liệu trước 15 phút</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                          <Filter className="h-5 w-5 text-primary" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-primary/80">Bộ lọc thông minh</p>
                            <p className="text-sm font-semibold text-slate-800">Lọc nhanh theo trạng thái, môn học, khung giờ và mức học phí</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                          <ShieldCheck className="h-5 w-5 text-emerald-500" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-emerald-500">Thanh toán an toàn</p>
                            <p className="text-sm font-semibold text-slate-800">Mã giao dịch và ngân hàng được lưu trữ để bạn tra cứu bất kỳ lúc nào</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="relative z-[1] pb-24" id="session-filter">
          <div className="container mx-auto px-6">
            <div className="mb-8 rounded-3xl border border-orange-100 bg-white/95 p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Bộ lọc buổi học</h2>
                  <p className="text-sm text-slate-500">Tuỳ chỉnh điều kiện tìm kiếm để nhanh chóng tìm được buổi học cần xem.</p>
                </div>
                <div className="flex items-center gap-2 text-sm text-orange-500">
                  <Filter className="h-4 w-4" />
                  Đang áp dụng {hasActiveFilters ? "bộ lọc tuỳ chỉnh" : "bộ lọc mặc định"}
                </div>
              </div>

              <form className="mt-6 space-y-6" onSubmit={handleApplyFilters}>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="session-name">Tên buổi học</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="session-name"
                        placeholder="Tìm theo tên buổi học"
                        value={formState.name}
                        onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
                        className="pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-status">Trạng thái</Label>
                    <FilterSelect
                      id="session-status"
                      value={formState.status}
                      onChange={(nextValue) => setFormState((prev) => ({ ...prev, status: nextValue }))}
                      options={STATUS_FILTER_OPTIONS}
                      placeholder="Chọn trạng thái"
                      icon={<Sparkles className="h-4 w-4 text-orange-400" />}
                    />
                    <p className="text-xs text-slate-500">{selectedStatusHelper}</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-subject">Môn học</Label>
                    <FilterSelect
                      id="session-subject"
                      value={formState.subjectId}
                      onChange={(nextValue) => setFormState((prev) => ({ ...prev, subjectId: nextValue }))}
                      options={subjectFilterOptions}
                      placeholder="Chọn môn học"
                      disabled={isLoadingSubjects}
                      isLoading={isLoadingSubjects}
                      errorText={isErrorSubjects ? "Không thể tải danh sách môn học" : undefined}
                      icon={<GraduationCap className="h-4 w-4 text-primary" />}
                    />
                    <div className="text-xs text-slate-500">
                      {selectedSubjectHelper}
                      {isErrorSubjects ? (
                        <span className="ml-1 text-rose-500">• Không thể đồng bộ danh sách, vui lòng thử lại</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-start-date">Từ ngày</Label>
                    <Input
                      id="session-start-date"
                      type="date"
                      value={formState.startDate}
                      onChange={(event) => setFormState((prev) => ({ ...prev, startDate: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-end-date">Đến ngày</Label>
                    <Input
                      id="session-end-date"
                      type="date"
                      value={formState.endDate}
                      onChange={(event) => setFormState((prev) => ({ ...prev, endDate: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-start-hour">Giờ bắt đầu</Label>
                    <Input
                      id="session-start-hour"
                      type="time"
                      value={formState.startHour}
                      onChange={(event) => setFormState((prev) => ({ ...prev, startHour: event.target.value }))}
                      step={60}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-end-hour">Giờ kết thúc</Label>
                    <Input
                      id="session-end-hour"
                      type="time"
                      value={formState.endHour}
                      onChange={(event) => setFormState((prev) => ({ ...prev, endHour: event.target.value }))}
                      step={60}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-min-price">Giá tối thiểu (VND)</Label>
                    <Input
                      id="session-min-price"
                      inputMode="numeric"
                      placeholder="Ví dụ: 100.000"
                      value={formState.minPrice}
                      onChange={(event) =>
                        setFormState((prev) => ({ ...prev, minPrice: formatVndInput(event.target.value) }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-max-price">Giá tối đa (VND)</Label>
                    <Input
                      id="session-max-price"
                      inputMode="numeric"
                      placeholder="Ví dụ: 300.000"
                      value={formState.maxPrice}
                      onChange={(event) =>
                        setFormState((prev) => ({ ...prev, maxPrice: formatVndInput(event.target.value) }))
                      }
                    />
                  </div>
                </div>

                {priceError ? (
                  <p className="text-sm text-rose-600">{priceError}</p>
                ) : null}

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer" disabled={Boolean(priceError)}>
                    Áp dụng bộ lọc
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
                    onClick={handleResetFilters}
                  >
                    Xoá bộ lọc
                  </Button>
                </div>
              </form>
            </div>

            {renderContent()}
          </div>
        </section>
      </main>
      <Footer />
      <BookingQrModal
        open={qrModalState.open && Boolean(qrModalState.qr)}
        qr={qrModalState.qr}
        remainingSeconds={qrCountdown}
        onClose={closeQrModal}
      />
    </>
  )
}


export default StudentSessionsPage

type BookingQrModalProps = {
  open: boolean
  qr: QrCodeResponse | null
  remainingSeconds: number
  onClose: () => void
}

const BookingQrModal = ({ open, qr, remainingSeconds, onClose }: BookingQrModalProps) => {
  if (!open || !qr) {
    return null
  }

  const qrDataUrl = qr.data?.qrDataURL
  const formattedCountdown = formatCountdownToLabel(remainingSeconds)

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-950/60 px-4 py-10 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-3xl border border-white/40 bg-white/95 p-8 shadow-[0_40px_120px_-32px_rgba(15,23,42,0.55)]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-500 shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <QrCode className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-xl font-semibold text-slate-900">Thanh toán để giữ chỗ</h3>
            <p className="mt-2 text-sm text-slate-600">
              {qr.desc ?? "Quét mã QR bằng ứng dụng ngân hàng để hoàn tất đặt buổi học."}
            </p>
          </div>
          <div className="w-full rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-8">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="QR thanh toán" className="mx-auto h-48 w-48 rounded-xl border border-slate-100" />
            ) : (
              <div className="flex h-48 w-full flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-sm text-slate-500">
                Không tải được QR code. Vui lòng kiểm tra lại kết nối.
              </div>
            )}
            <p className="mt-4 text-xs uppercase tracking-[0.3em] text-slate-400">Mã giao dịch</p>
            <p className="text-lg font-semibold text-slate-900">{qr.code}</p>
          </div>
          <p className="text-sm text-slate-600">
            Mã sẽ hết hạn sau
            <span className="mx-2 inline-flex items-center rounded-full bg-slate-900/90 px-3 py-1 text-xs font-semibold text-white">
              {formattedCountdown}
            </span>
            Vui lòng thanh toán trong thời gian này.
          </p>
          <Button
            type="button"
            variant="outline"
            className="w-full border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
            onClick={onClose}
          >
            Đóng
          </Button>
        </div>
      </div>
    </div>
  )
}

const formatCountdownToLabel = (value: number) => {
  const safeValue = Math.max(0, Math.floor(value))
  const minutes = Math.floor(safeValue / 60)
  const seconds = safeValue % 60
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
}
