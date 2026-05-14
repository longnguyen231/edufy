"use client"

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react"
import Link from "next/link"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Clock3,
  Filter,
  GraduationCap,
  Info,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Wallet,
  X,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { toast } from "sonner"

import Footer from "@/src/component/Footer"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import FilterSelect, { type FilterSelectOption } from "@/src/component/ui/FilterSelect"
import { getSessionStatusBadgeClass, getSessionStatusLabel } from "@/src/constant/session"
import { useAuth } from "@/src/hook/useAuth"
import sessionService, { type CreateSessionPayload, type SessionFilters } from "@/src/service/session"
import subjectService from "@/src/service/subject"
import preferenceService from "@/src/service/preferences"
import type { Preferences } from "@/src/type/student"
import type { SessionListResult, SessionStatus } from "@/src/type/session"
import type { Subject } from "@/src/type/subject"
import { formatSessionDate, formatSessionHour, formatSessionPrice } from "@/src/util/session"

type TutorGuidelineSection = {
  title: string
  icon: LucideIcon
  accent: string
  notes: Array<{ label: string; message: string }>
}

const TUTOR_GUIDELINE_SECTIONS: TutorGuidelineSection[] = [
  {
    title: "Trạng thái xác nhận",
    icon: CalendarClock,
    accent: "text-orange-500",
    notes: [
      {
        label: "Trước khi kết thúc",
        message: "Buổi học đã được xác nhận. Sau khi kết thúc, bạn có thể đánh dấu hoàn tất và tải bằng chứng.",
      },
      {
        label: "Sau khi kết thúc (trong 24 giờ)",
        message:
          "Buổi học đã kết thúc. Vui lòng đánh dấu hoàn tất và tải bằng chứng trong vòng 24 giờ để tránh phát sinh yêu cầu hoàn tiền từ học viên.",
      },
      {
        label: "Sau khi kết thúc (quá 24 giờ)",
        message:
          "Buổi học đã quá hạn 24 giờ kể từ khi kết thúc. Học viên có thể tạo yêu cầu hoàn tiền hoặc hệ thống xử lý theo quy định.",
      },
    ],
  },
  {
    title: "Trạng thái chờ xác nhận",
    icon: Clock3,
    accent: "text-amber-500",
    notes: [
      {
        label: "Trước khi kết thúc",
        message: "Buổi học đang ở trạng thái chờ xác nhận. Vui lòng xác nhận trước giờ học nếu bạn sẽ dạy buổi này.",
      },
      {
        label: "Buổi học đã là quá khứ",
        message: "Buổi học đã kết thúc nhưng chưa được xác nhận. Hệ thống sẽ tự xử lý trạng thái vào 00:00 (giờ Việt Nam).",
      },
    ],
  },
  {
    title: "Quy định huỷ buổi học (24 giờ)",
    icon: AlertCircle,
    accent: "text-rose-500",
    notes: [
      {
        label: "Huỷ trước 24 giờ",
        message: "Bạn có thể huỷ buổi học nếu còn ít nhất 24 giờ trước khi bắt đầu.",
      },
      {
        label: "Trong vòng 24 giờ",
        message: "Bạn không thể huỷ buổi học trong vòng 24 giờ trước khi buổi học bắt đầu.",
      },
    ],
  },
  {
    title: "Khi gia sư huỷ buổi học",
    icon: Info,
    accent: "text-slate-500",
    notes: [
      {
        label: "Hoàn tiền tự động",
        message: "Nếu bạn huỷ buổi học, học sinh sẽ được tạo hoàn tiền.",
      },
    ],
  },
]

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

type TutorFormState = ReturnType<typeof createDefaultFormState>

const parsePriceInput = (value: string): number | null => {
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }
  const parsed = Number(trimmed)
  return Number.isNaN(parsed) ? null : parsed
}



const STATUS_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "PENDING", label: getSessionStatusLabel("PENDING") },
  { value: "CONFIRMED", label: getSessionStatusLabel("CONFIRMED") },
  { value: "CANCELLED_BY_TUTOR", label: getSessionStatusLabel("CANCELLED_BY_TUTOR") },
  { value: "CANCELLED_BY_STUDENT", label: getSessionStatusLabel("CANCELLED_BY_STUDENT") },
  { value: "COMPLETED", label: getSessionStatusLabel("COMPLETED") },
  { value: "CANCELLED", label: "Đã huỷ" },
];

const createDefaultSessionForm = () => ({
  name: "",
  date: "",
  startHour: "",
  endHour: "",
  price: "",
  subjectId: "all",
})

const normalizeHourInput = (value: string) => {
  if (!value) {
    return value
  }
  return value.length === 5 ? `${value}:00` : value
}

const TutorSessionsPage = () => {
  const { user, isAuthenticated } = useAuth()
  const accountId = user?.id ?? null
  const normalizedRole = user?.role?.toLowerCase()
  const roleCollection = Array.isArray(user?.roles)
    ? user.roles.map((role) => (typeof role === "string" ? role.toLowerCase() : ""))
    : []
  const isTutor = normalizedRole === "tutor" || roleCollection.some((role) => role.includes("tutor"))

  const resolvedAccountId = isAuthenticated && isTutor ? accountId : null

  const [formState, setFormState] = useState<TutorFormState>(() => createDefaultFormState())
  const [appliedFilters, setAppliedFilters] = useState<TutorFormState>(() => createDefaultFormState())
  const [createForm, setCreateForm] = useState(() => createDefaultSessionForm())
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [hasAttemptedCreate, setHasAttemptedCreate] = useState(false)
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const {
    data: subjects = [],
    isLoading: isLoadingSubjects,
    isError: isErrorSubjects,
  } = useQuery<Subject[]>({
    queryKey: ["subjects", "tutor"],
    queryFn: () => subjectService.getSubjects(),
    staleTime: 5 * 60 * 1000,
  })



  const subjectFilterOptions = useMemo<FilterSelectOption[]>(() => {
    const base: FilterSelectOption[] = [{ value: "all", label: "Tất cả môn học" }]
    if (isErrorSubjects) {
      base.push({ value: "__error", label: "Không thể tải danh sách môn học", disabled: true })
    } else {
      subjects.forEach((subject) => {
        base.push({ value: subject.id, label: subject.name })
      })
    }
    return base
  }, [subjects, isErrorSubjects])
  const {
    data: tutorPreferences,
    isLoading: isLoadingPreferences,
    isError: isErrorPreferences,
  } = useQuery<Preferences>({
    queryKey: ["tutor-preferences", resolvedAccountId],
    queryFn: () => {
      if (!resolvedAccountId) {
        throw new Error("Không tìm thấy mã tài khoản.")
      }
      return preferenceService.getTutorPreferences(resolvedAccountId)
    },
    enabled: Boolean(resolvedAccountId),
    staleTime: 3 * 60 * 1000,
  })

  const preferredSubjects = tutorPreferences?.subjects ?? []

  const priceError = useMemo(() => {
    const minValue = parsePriceInput(formState.minPrice)
    const maxValue = parsePriceInput(formState.maxPrice)
    if (minValue != null && maxValue != null && minValue > maxValue) {
      return "Giá tối thiểu không được lớn hơn giá tối đa"
    }
    return ""
  }, [formState.minPrice, formState.maxPrice])

  const createPriceError = useMemo(() => {
    const value = parsePriceInput(createForm.price)
    if (value == null || value <= 0) {
      return "Học phí phải lớn hơn 0"
    }
    return ""
  }, [createForm.price])

  const createTimeError = useMemo(() => {
    if (!createForm.startHour || !createForm.endHour) {
      return "Vui lòng chọn giờ bắt đầu và kết thúc"
    }
    const parseToMinutes = (time: string) => {
      const sanitized = time.replace(/[^0-9:]/g, "").trim()
      const [hourPart = "", minutePart = ""] = sanitized.split(":")
      const hour = Number(hourPart)
      const minute = Number(minutePart)
      if (Number.isNaN(hour) || Number.isNaN(minute)) {
        return null
      }
      return ((hour % 24) * 60) + minute
    }
    const start = parseToMinutes(createForm.startHour)
    const end = parseToMinutes(createForm.endHour)
    if (start == null || end == null) {
      return "Định dạng giờ không hợp lệ"
    }
    if (end <= start) {
      return "Giờ kết thúc phải muộn hơn giờ bắt đầu"
    }
    if (end - start < 60) {
      return "Buổi dạy phải kéo dài ít nhất 60 phút"
    }
    return ""
  }, [createForm.startHour, createForm.endHour])

  const createFormError = useMemo(() => {
    if (isLoadingPreferences) {
      return "Đang tải danh sách môn dạy của bạn"
    }
    if (isErrorPreferences) {
      return "Không thể tải môn dạy. Vui lòng thử lại."
    }
    if (!createForm.name.trim()) {
      return "Vui lòng nhập tên buổi dạy"
    }
    if (!createForm.date) {
      return "Vui lòng chọn ngày diễn ra"
    }
    if (preferredSubjects.length === 0) {
      return "Bạn chưa chọn môn dạy trong hồ sơ. Hãy cập nhật môn dạy trước khi tạo buổi."
    }
    if (createForm.subjectId === "all") {
      return "Vui lòng chọn môn dạy trong danh sách đã đăng ký"
    }
    if (createTimeError) {
      return createTimeError
    }
    if (createPriceError) {
      return createPriceError
    }
    if (!resolvedAccountId) {
      return "Không xác định được mã tài khoản gia sư"
    }
    return ""
  }, [
    createForm,
    createPriceError,
    createTimeError,
    isErrorPreferences,
    isLoadingPreferences,
    preferredSubjects.length,
    resolvedAccountId,
  ])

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
      minPrice,
      maxPrice,
    }
  }, [appliedFilters])

  const queryKey = useMemo(
    () => ["tutor-sessions", resolvedAccountId, page, queryFilters] as const,
    [resolvedAccountId, page, queryFilters],
  )

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery<SessionListResult>({
    queryKey,
    queryFn: () => {
      if (!resolvedAccountId) {
        throw new Error("Không tìm thấy mã tài khoản.")
      }
      return sessionService.getSessions("tutor", {
        page: page - 1,
        size: PAGE_SIZE,
        filters: queryFilters,
      })
    },
    enabled: Boolean(resolvedAccountId),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  })

  const createSessionMutation = useMutation({
    mutationFn: (payload: CreateSessionPayload) => sessionService.createSession(payload),
    onSuccess: () => {
      toast.success("Đã tạo buổi dạy mới")
      setCreateForm(createDefaultSessionForm())
      setIsCreateOpen(false)
      setPage(1)
      void queryClient.invalidateQueries({ queryKey })
    },
    onError: (mutationError) => {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Không thể tạo buổi dạy mới. Vui lòng thử lại."
      toast.error("Tạo buổi dạy thất bại", { description: message })
    },
  })

  const sessions = data?.data ?? []
  const total = data?.metadata.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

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

  const handleScrollToFilter = () => {
    const element = document.getElementById("tutor-session-filter")
    element?.scrollIntoView({ behavior: "smooth" })
  }

  const handleCreateFormChange = (field: keyof ReturnType<typeof createDefaultSessionForm>) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = event.target.value
    setCreateForm((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  useEffect(() => {
    if (!isCreateOpen) return
    if (preferredSubjects.length === 0) {
      if (createForm.subjectId !== "all") {
        setCreateForm((previous) => ({ ...previous, subjectId: "all" }))
      }
      return
    }
    const exists = preferredSubjects.some((subject) => subject.id === createForm.subjectId)
    if (!exists) {
      setCreateForm((previous) => ({ ...previous, subjectId: preferredSubjects[0].id }))
    }
  }, [createForm.subjectId, isCreateOpen, preferredSubjects])

  useEffect(() => {
    if (isCreateOpen) {
      setHasAttemptedCreate(false)
    }
  }, [isCreateOpen])

  const handleCreateSession = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setHasAttemptedCreate(true)
    if (createFormError || !resolvedAccountId) {
      return
    }
    const priceValue = parsePriceInput(createForm.price)
    if (priceValue == null) {
      return
    }
    const payload: CreateSessionPayload = {
      name: createForm.name.trim(),
      date: createForm.date,
      startHour: normalizeHourInput(createForm.startHour),
      endHour: normalizeHourInput(createForm.endHour),
      price: priceValue,
      subjectId: createForm.subjectId,
      accountId: resolvedAccountId,
    }
    createSessionMutation.mutate(payload)
  }

  const handleCloseCreateForm = () => {
    if (createSessionMutation.isPending) {
      return
    }
    setIsCreateOpen(false)
    setCreateForm(createDefaultSessionForm())
    setHasAttemptedCreate(false)
  }

  const renderContent = () => {
    if (!resolvedAccountId) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-white/80 p-10 text-center">
          <h3 className="text-lg font-semibold text-slate-800">Bạn cần đăng nhập để xem lịch dạy</h3>
          <p className="mt-2 text-sm text-slate-500">
            Hãy đăng nhập bằng tài khoản gia sư để hệ thống hiển thị những buổi dạy đã được đặt.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/">Đăng nhập ngay</Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={() => handleScrollToFilter()}
            >
              Xem bộ lọc
            </Button>
          </div>
        </div>
      )
    }

    if (isLoading) {
      return (
        <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-3xl border border-orange-100 bg-white/90 p-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-600">Đang tải các buổi dạy, vui lòng chờ trong giây lát…</p>
        </div>
      )
    }

    if (isError) {
      const message = error instanceof Error ? error.message : "Không thể tải danh sách buổi dạy."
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
          <h3 className="text-base font-semibold text-slate-800">Chưa có buổi dạy phù hợp với bộ lọc</h3>
          <p className="mt-2 text-sm text-slate-600">
            Khi học viên đặt lịch hoặc bạn điều chỉnh bộ lọc, các buổi dạy sẽ được hiển thị ở đây.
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
              {total} buổi dạy
            </span>
            theo bộ lọc hiện tại.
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
            const isUnbooked = session.status == null
            const statusBadgeClass = isUnbooked
              ? "bg-slate-100 text-slate-600 border border-slate-200"
              : getSessionStatusBadgeClass(session.status)
            const statusLabel = isUnbooked
              ? "Chưa có học viên đặt"
              : session.status === "CANCELLED"
                ? "Đã huỷ"
                : getSessionStatusLabel(session.status)
            return (
              <div
                key={session.id}
                className="h-full overflow-hidden rounded-3xl border border-orange-100 bg-white/95 p-6 shadow-sm transition hover:border-orange-200 hover:shadow-lg"
              >
                <Link
                  href={`/tutor/sessions/${session.id}`}
                  className="group block space-y-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                >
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
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusBadgeClass}`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  <dl className="space-y-3 text-sm text-slate-600">
                    <div className="flex items-center gap-3 rounded-2xl bg-orange-50/60 p-3">
                      <CalendarClock className="h-5 w-5 text-orange-500" />
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-orange-500">Ngày dạy</dt>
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
                </Link>

                <div className="mt-5 flex justify-end">
                  <Link
                    href={`/tutor/sessions/${session.id}`}
                    className="text-sm font-semibold text-primary transition hover:text-primary/80"
                  >
                    Xem chi tiết
                  </Link>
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
              className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50 cursor-pointer"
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
              className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50 cursor-pointer"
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
      {isCreateOpen ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={handleCloseCreateForm}
          />
          <div
            className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl border border-white/70 bg-white p-8 shadow-[0_38px_90px_-40px_rgba(15,23,42,0.5)]"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleCloseCreateForm}
              disabled={createSessionMutation.isPending}
              className="absolute right-6 top-6 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 disabled:cursor-not-allowed"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex flex-wrap items-start gap-4">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.35em] text-orange-500">
                  <Sparkles className="h-3 w-3" />
                  New Session
                </p>
                <h2 className="mt-3 text-2xl font-bold text-slate-900">Tạo buổi dạy mới</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Điền thông tin chi tiết để mở lịch dạy và thông báo cho học viên tiềm năng.
                </p>
              </div>
            </div>

            <form className="mt-6 space-y-6" onSubmit={handleCreateSession}>
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="create-session-name-modal">Tên buổi dạy</Label>
                  <Input
                    id="create-session-name-modal"
                    placeholder="Ví dụ: Buổi học Toán chương 3"
                    value={createForm.name}
                    onChange={handleCreateFormChange("name")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-session-date-modal">Ngày diễn ra</Label>
                  <Input
                    id="create-session-date-modal"
                    type="date"
                    value={createForm.date}
                    onChange={handleCreateFormChange("date")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-session-subject-modal">Môn học</Label>
                  <select
                    id="create-session-subject-modal"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm focus:border-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-200"
                    value={createForm.subjectId}
                    onChange={handleCreateFormChange("subjectId")}
                    disabled={isLoadingPreferences || preferredSubjects.length === 0}
                  >
                    <option value="all">Chọn môn dạy</option>
                    {preferredSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                  {isLoadingPreferences ? (
                    <p className="text-xs text-slate-500">Đang tải môn dạy của bạn...</p>
                  ) : isErrorPreferences ? (
                    <p className="text-xs text-rose-600">Không thể tải danh sách môn dạy. Vui lòng thử lại.</p>
                  ) : preferredSubjects.length === 0 ? (
                    <p className="text-xs text-orange-600">
                      Bạn chưa đăng ký môn dạy. Hãy cập nhật trong hồ sơ trước khi tạo buổi.
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-session-start-modal">Giờ bắt đầu</Label>
                  <Input
                    id="create-session-start-modal"
                    type="time"
                    value={createForm.startHour}
                    onChange={handleCreateFormChange("startHour")}
                    step={60}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-session-end-modal">Giờ kết thúc</Label>
                  <Input
                    id="create-session-end-modal"
                    type="time"
                    value={createForm.endHour}
                    onChange={handleCreateFormChange("endHour")}
                    step={60}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-session-price-modal">Học phí (VND)</Label>
                  <Input
                    id="create-session-price-modal"
                    type="number"
                    min={0}
                    step="5000"
                    placeholder="Ví dụ: 150000"
                    value={createForm.price}
                    onChange={handleCreateFormChange("price")}
                  />
                </div>
              </div>

              {hasAttemptedCreate && createFormError ? (
                <p className="text-sm text-rose-600">{createFormError}</p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="submit"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                  disabled={
                    createSessionMutation.isPending || (hasAttemptedCreate && Boolean(createFormError))
                  }
                >
                  {createSessionMutation.isPending ? "Đang tạo..." : "Tạo buổi dạy"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50 cursor-pointer"
                  onClick={() => {
                    setCreateForm(createDefaultSessionForm())
                    setHasAttemptedCreate(false)
                  }}
                  disabled={createSessionMutation.isPending}
                >
                  Xoá thông tin
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="text-slate-500 hover:text-slate-700 cursor-pointer"
                  onClick={handleCloseCreateForm}
                  disabled={createSessionMutation.isPending}
                >
                  Huỷ
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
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
                      Edufy Tutor
                    </p>
                    <h1 className="mt-4 text-4xl font-black text-slate-900 sm:text-5xl">Buổi dạy của tôi</h1>
                    <p className="mt-4 text-base text-slate-600">
                      Quản trị toàn bộ lịch dạy, kiểm tra trạng thái và điều phối thời gian để đồng hành cùng học viên hiệu quả nhất.
                    </p>
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                      <Button
                        type="button"
                        className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                        onClick={() => setIsCreateOpen(true)}
                        disabled={!resolvedAccountId}
                      >
                        Tạo buổi dạy mới
                      </Button>
                      <Button asChild variant="outline" className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50">
                        <Link href="/tutor">
                          Xem trang gia sư
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="border-transparent bg-orange-100/70 text-orange-600 shadow-inner hover:border-orange-200 hover:bg-orange-100 cursor-pointer"
                        onClick={handleScrollToFilter}
                      >
                        Bắt đầu lọc lịch dạy
                      </Button>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -top-10 right-6 h-24 w-24 rounded-full bg-orange-200/40 blur-3xl" aria-hidden="true" />
                    <div className="relative space-y-4 rounded-3xl bg-gradient-to-br from-orange-50 via-white to-orange-100 p-6 shadow-[0_28px_56px_-36px_rgba(248,113,31,0.45)]">
                      <h2 className="text-lg font-semibold text-slate-900">Góc điều phối nhanh</h2>
                      <p className="text-sm text-slate-500">
                        Theo dõi các buổi dạy đã xác nhận, buổi đang chờ và nguồn thu dự kiến trong cùng một màn hình.
                      </p>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                          <CalendarClock className="h-5 w-5 text-orange-500" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-orange-400">Nhắc lịch dạy</p>
                            <p className="text-sm font-semibold text-slate-800">Chuẩn bị giáo án trước giờ lên lớp 15 phút để buổi học luôn trọn vẹn</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                          <Filter className="h-5 w-5 text-primary" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-primary/80">Tuỳ chỉnh bộ lọc</p>
                            <p className="text-sm font-semibold text-slate-800">Lọc theo trạng thái, môn học, khung giờ và mức học phí</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm">
                          <Wallet className="h-5 w-5 text-emerald-500" />
                          <div>
                            <p className="text-xs uppercase tracking-wide text-emerald-500">Doanh thu dự kiến</p>
                            <p className="text-sm font-semibold text-slate-800">Theo dõi học phí từng buổi để tối ưu kế hoạch giảng dạy của bạn</p>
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

        <section className="relative z-[1] pb-16">
          <div className="container mx-auto px-6">
            <div className="rounded-3xl border border-orange-100 bg-white/95 p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.4em] text-orange-400">Lưu ý vận hành</p>
                  <h2 className="mt-2 text-2xl font-bold text-slate-900">Quy định dành cho gia sư</h2>
                  <p className="mt-1 text-sm text-slate-500">Nhớ kiểm tra thời hạn xác nhận, hoàn tất và quy định huỷ để tránh khiếu nại từ học viên.</p>
                </div>
                <Sparkles className="h-10 w-10 text-orange-400" />
              </div>
              <div className="mt-8 grid gap-6 lg:grid-cols-2">
                {TUTOR_GUIDELINE_SECTIONS.map((section) => {
                  const Icon = section.icon
                  return (
                    <div key={section.title} className="space-y-4 rounded-3xl border border-slate-100 bg-slate-50/70 p-6 shadow-inner">
                      <div className="flex items-center gap-3">
                        <span className={`flex h-10 w-10 items-center justify-center rounded-full bg-white shadow ${section.accent}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <h3 className="text-base font-semibold text-slate-900">{section.title}</h3>
                      </div>
                      <ul className="space-y-3 text-sm text-slate-600">
                        {section.notes.map((note) => (
                          <li key={`${section.title}-${note.label}`} className="rounded-2xl border border-white/60 bg-white p-4 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{note.label}</p>
                            <p className="mt-1 text-sm text-slate-700">{note.message}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="relative z-[1] pb-24" id="tutor-session-filter">
          <div className="container mx-auto px-6">
            <div className="mb-8 rounded-3xl border border-orange-100 bg-white/95 p-8 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Bộ lọc buổi dạy</h2>
                  <p className="text-sm text-slate-500">Lọc danh sách theo tên buổi, trạng thái, môn học và thời gian để tối ưu lịch dạy.</p>
                </div>
                <div className="flex items-center gap-2 text-sm text-orange-500">
                  <Filter className="h-4 w-4" />
                  Đang áp dụng {hasActiveFilters ? "bộ lọc tuỳ chỉnh" : "bộ lọc mặc định"}
                </div>
              </div>

              <form className="mt-6 space-y-6" onSubmit={handleApplyFilters}>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-name">Tên buổi dạy</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="tutor-session-name"
                        placeholder="Tìm theo tên buổi dạy"
                        value={formState.name}
                        onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
                        className="pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-status">Trạng thái</Label>
                    <FilterSelect
                      id="tutor-session-status"
                      value={formState.status}
                      options={STATUS_FILTER_OPTIONS}
                      icon={<Filter className="h-4 w-4" />}
                      onChange={(nextValue) => setFormState((prev) => ({ ...prev, status: nextValue }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-subject">Môn học</Label>
                    <FilterSelect
                      id="tutor-session-subject"
                      value={formState.subjectId}
                      options={subjectFilterOptions}
                      icon={<GraduationCap className="h-4 w-4 text-primary" />}
                      onChange={(nextValue) => setFormState((prev) => ({ ...prev, subjectId: nextValue }))}
                      disabled={isLoadingSubjects}
                    />
                    {isLoadingSubjects ? (
                      <p className="text-xs text-slate-500">Đang tải danh sách môn học...</p>
                    ) : isErrorSubjects ? (
                      <p className="text-xs text-rose-600">Không thể tải danh sách môn học. Vui lòng thử lại.</p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-start-date">Từ ngày</Label>
                    <Input
                      id="tutor-session-start-date"
                      type="date"
                      value={formState.startDate}
                      onChange={(event) => setFormState((prev) => ({ ...prev, startDate: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-end-date">Đến ngày</Label>
                    <Input
                      id="tutor-session-end-date"
                      type="date"
                      value={formState.endDate}
                      onChange={(event) => setFormState((prev) => ({ ...prev, endDate: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-start-hour">Giờ bắt đầu</Label>
                    <Input
                      id="tutor-session-start-hour"
                      type="time"
                      value={formState.startHour}
                      onChange={(event) => setFormState((prev) => ({ ...prev, startHour: event.target.value }))}
                      step={60}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-end-hour">Giờ kết thúc</Label>
                    <Input
                      id="tutor-session-end-hour"
                      type="time"
                      value={formState.endHour}
                      onChange={(event) => setFormState((prev) => ({ ...prev, endHour: event.target.value }))}
                      step={60}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-min-price">Giá tối thiểu (VND)</Label>
                    <Input
                      id="tutor-session-min-price"
                      type="number"
                      min={0}
                      step="1000"
                      placeholder="Ví dụ: 100000"
                      value={formState.minPrice}
                      onChange={(event) => setFormState((prev) => ({ ...prev, minPrice: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tutor-session-max-price">Giá tối đa (VND)</Label>
                    <Input
                      id="tutor-session-max-price"
                      type="number"
                      min={0}
                      step="1000"
                      placeholder="Ví dụ: 300000"
                      value={formState.maxPrice}
                      onChange={(event) => setFormState((prev) => ({ ...prev, maxPrice: event.target.value }))}
                    />
                  </div>
                </div>

                {priceError ? <p className="text-sm text-rose-600">{priceError}</p> : null}

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer" disabled={Boolean(priceError)}>
                    Áp dụng bộ lọc
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50 cursor-pointer"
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
    </>
  )
}

export default TutorSessionsPage
