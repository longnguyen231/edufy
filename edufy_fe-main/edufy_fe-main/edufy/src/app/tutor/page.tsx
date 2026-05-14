"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, keepPreviousData } from "@tanstack/react-query"
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Clock,
  Coins,
  Filter,
  Loader2,
  MapPin,
  Heart,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Phone,
  Mail,
  Users,
  BookOpen,
  Crown,
} from "lucide-react"

import Footer from "@/src/component/Footer"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import FilterSelect, { type FilterSelectOption } from "@/src/component/ui/FilterSelect"
import subjectService from "@/src/service/subject"
import tutorService from "@/src/service/tutor"
import favouriteService from "@/src/service/favourite"
import { cn } from "@/src/lib/utils"
import type { Subject } from "@/src/type/subject"
import type { TutorDirectoryItem, TutorListResponse } from "@/src/type/tutor"
import { formatVndInput, parseVndInputToNumber } from "@/src/util/currency"
import { toast } from "sonner"

const PAGE_SIZE = 9

type SortDirection = "asc" | "desc"

type FormState = {
  name: string
  subjectId: string
  minPrice: string
  maxPrice: string
  date: string
  startHour: string
  endHour: string
  sortDir: SortDirection
}

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: "desc", label: "Gia sư nổi bật" },
  { value: "asc", label: "Gia sư mới nhất" },
]

const createDefaultFormState = (): FormState => ({
  name: "",
  subjectId: "all",
  minPrice: "",
  maxPrice: "",
  date: "",
  startHour: "",
  endHour: "",
  sortDir: "desc",
})

const formatCurrency = (value?: number | null) => {
  if (value == null || Number.isNaN(value)) {
    return "Thoả thuận"
  }
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value)
}

const formatName = (tutor: TutorDirectoryItem) => {
  const fullName = tutor.fullName?.trim()
  if (fullName) {
    return fullName
  }

  const parts = [tutor.lastName, tutor.firstName]
    .map((part) => part?.trim())
    .filter(Boolean)

  if (parts.length > 0) {
    return parts.join(" ")
  }
  return "Gia sư Edufy"
}

const formatGender = (gender: number | null) => {
  if (gender === 1) {
    return "Nam"
  }
  if (gender === 2) {
    return "Nữ"
  }
  if (gender === 3) {
    return "Khác"
  }
  return "Không xác định"
}

type SubscriptionRank = {
  label: string
  badgeClassName: string
  boostLabel: string
}

const buildSubscriptionRank = (boostWeight?: number | null): SubscriptionRank => {
  const weight = typeof boostWeight === "number" && !Number.isNaN(boostWeight) ? boostWeight : 0

  if (weight >= 15) {
    return {
      label: "Hạng Kim cương",
      badgeClassName: "border-cyan-200 bg-cyan-50 text-cyan-700",
      boostLabel: `+${weight} điểm ưu tiên`,
    }
  }

  if (weight >= 10) {
    return {
      label: "Hạng Vàng",
      badgeClassName: "border-amber-200 bg-amber-50 text-amber-700",
      boostLabel: `+${weight} điểm ưu tiên`,
    }
  }

  if (weight >= 5) {
    return {
      label: "Hạng Bạc",
      badgeClassName: "border-slate-200 bg-slate-50 text-slate-700",
      boostLabel: `+${weight} điểm ưu tiên`,
    }
  }

  if (weight >= 1) {
    return {
      label: "Hạng Đồng",
      badgeClassName: "border-orange-200 bg-orange-50 text-orange-700",
      boostLabel: `+${weight} điểm ưu tiên`,
    }
  }

  return {
    label: "Hạng Tiêu chuẩn",
    badgeClassName: "border-slate-200 bg-white text-slate-600",
    boostLabel: "Chưa có điểm ưu tiên",
  }
}

const parseNumberInput = (value: string) => {
  const parsed = parseVndInputToNumber(value)
  return parsed == null ? undefined : parsed
}

const buildPriceLabel = (tutor: TutorDirectoryItem) => {
  if (tutor.pricePerHour != null) {
    return `${formatCurrency(tutor.pricePerHour)} / giờ`
  }

  if (tutor.minPrice != null && tutor.maxPrice != null) {
    return `${formatCurrency(tutor.minPrice)} - ${formatCurrency(tutor.maxPrice)} / giờ`
  }

  if (tutor.minPrice != null) {
    return `Từ ${formatCurrency(tutor.minPrice)} / giờ`
  }

  if (tutor.maxPrice != null) {
    return `Đến ${formatCurrency(tutor.maxPrice)} / giờ`
  }

  return "Liên hệ để biết học phí"
}

const TutorPage = () => {
  const [formState, setFormState] = useState<FormState>(() => createDefaultFormState())
  const [appliedFilters, setAppliedFilters] = useState<FormState>(() => createDefaultFormState())
  const [page, setPage] = useState(1)
  const [savingTutorId, setSavingTutorId] = useState<string | null>(null)
  const [favouriteOverrides, setFavouriteOverrides] = useState<Record<string, boolean>>({})

  const favouriteMutation = useMutation<
    Awaited<ReturnType<typeof favouriteService.saveFavouriteTutor>>,
    Error,
    { tutorId: string; action: "add" | "remove" }
  >({
    mutationFn: async ({ tutorId, action }) => {
      setSavingTutorId(tutorId)
      if (action === "add") {
        return favouriteService.saveFavouriteTutor({ tutorId })
      }
      return favouriteService.deleteFavouriteTutor(tutorId)
    },
    onSuccess: (response, variables) => {
      const fallbackMessage =
        variables.action === "add"
          ? "Lưu gia sư yêu thích thành công."
          : "Đã xoá gia sư khỏi danh sách yêu thích."
      const message = response.message?.trim() || fallbackMessage
      toast.success(message)
      setFavouriteOverrides((previous) => ({
        ...previous,
        [variables.tutorId]: variables.action === "add",
      }))
    },
    onError: (error, variables) => {
      const fallbackMessage =
        variables?.action === "add"
          ? "Không thể lưu gia sư yêu thích. Vui lòng thử lại."
          : "Không thể xoá gia sư yêu thích. Vui lòng thử lại."
      const normalizedMessage = error.message ? error.message.trim() : ""
      toast.error(normalizedMessage || fallbackMessage)
    },
    onSettled: () => {
      setSavingTutorId(null)
    },
  })

  const handleToggleFavourite = (tutorId: string, isCurrentlyFavourite: boolean) => {
    favouriteMutation.mutate({ tutorId, action: isCurrentlyFavourite ? "remove" : "add" })
  }

  const {
    data: subjectOptions = [],
    isLoading: isLoadingSubjects,
    isError: isErrorSubjects,
  } = useQuery<Subject[]>({
    queryKey: ["subjects"],
    queryFn: () => subjectService.getSubjects(),
    staleTime: 5 * 60 * 1000,
  })

  const subjectFilterOptions = useMemo<FilterSelectOption[]>(() => {
    const base: FilterSelectOption[] = [{ value: "all", label: "Tất cả môn" }]
    subjectOptions.forEach((subject) => {
      base.push({ value: subject.id, label: subject.name })
    })
    return base
  }, [subjectOptions])

  const priceError = useMemo(() => {
    const minValue = parseNumberInput(formState.minPrice)
    const maxValue = parseNumberInput(formState.maxPrice)
    if (minValue != null && maxValue != null && minValue > maxValue) {
      return "Giá tối thiểu không được lớn hơn giá tối đa"
    }
    return ""
  }, [formState.minPrice, formState.maxPrice])

  const queryFilters = useMemo(() => {
    const minPrice = parseNumberInput(appliedFilters.minPrice)
    const maxPrice = parseNumberInput(appliedFilters.maxPrice)

    return {
      name: appliedFilters.name.trim() || undefined,
      subjectId: appliedFilters.subjectId !== "all" ? appliedFilters.subjectId : undefined,
      minPrice,
      maxPrice,
      date: appliedFilters.date || undefined,
      startHour: appliedFilters.startHour || undefined,
      endHour: appliedFilters.endHour || undefined,
      sortDir: appliedFilters.sortDir,
    }
  }, [appliedFilters])

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery<TutorListResponse>({
    queryKey: [
      "tutor-directory",
      {
        page,
        ...queryFilters,
      },
    ],
    queryFn: () =>
      tutorService.getTutorList({
        page: page - 1,
        size: PAGE_SIZE,
        name: queryFilters.name,
        subjectId: queryFilters.subjectId,
        minPrice: queryFilters.minPrice,
        maxPrice: queryFilters.maxPrice,
        date: queryFilters.date,
        startHour: queryFilters.startHour,
        endHour: queryFilters.endHour,
        sortDir: queryFilters.sortDir,
      }),
    placeholderData: keepPreviousData,
  })

  const tutors = data?.items ?? []
  const total = data?.total ?? 0
  const pageSize = data?.size ?? PAGE_SIZE
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1
  const endItem = total === 0 ? 0 : Math.min(page * pageSize, total)
  const showPaginationBar = !isLoading && !isError && total > 0

  useEffect(() => {
    if (tutors.length === 0) {
      return
    }
    setFavouriteOverrides((previous) => {
      let changed = false
      const next = { ...previous }
      tutors.forEach((tutor) => {
        if (next[tutor.id] !== undefined) {
          return
        }
        if (typeof tutor.saved === "boolean") {
          next[tutor.id] = tutor.saved
          changed = true
        }
      })
      return changed ? next : previous
    })
  }, [tutors])

  useEffect(() => {
  }, [tutors])

  const selectedSubjectLabel = useMemo(() => {
    if (appliedFilters.subjectId === "all") {
      return "Tất cả môn"
    }

    return (
      subjectOptions.find((subject) => subject.id === appliedFilters.subjectId)?.name || "Môn đã chọn"
    )
  }, [appliedFilters.subjectId, subjectOptions])

  const sortLabel = useMemo(() => {
    return (
      SORT_OPTIONS.find((option) => option.value === appliedFilters.sortDir)?.label || "Gia sư nổi bật"
    )
  }, [appliedFilters.sortDir])

  const scheduleFilterLabel = useMemo(() => {
    const parts: string[] = []

    if (appliedFilters.date) {
      parts.push(appliedFilters.date)
    }

    if (appliedFilters.startHour && appliedFilters.endHour) {
      parts.push(`${appliedFilters.startHour} - ${appliedFilters.endHour}`)
    } else if (appliedFilters.startHour || appliedFilters.endHour) {
      parts.push(appliedFilters.startHour || appliedFilters.endHour || "")
    }

    return parts.length > 0 ? parts.join(" • ") : null
  }, [appliedFilters.date, appliedFilters.startHour, appliedFilters.endHour])

  const handleFormChange = (
    field: keyof typeof formState,
    value: string,
  ) => {
    const normalizedValue = field === "minPrice" || field === "maxPrice"
      ? formatVndInput(value)
      : value
    setFormState((prev) => ({
      ...prev,
      [field]: normalizedValue,
    }))
  }

  const handleApplyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (priceError) {
      return
    }
    setAppliedFilters({ ...formState })
    setPage(1)
  }

  const handleResetFilters = () => {
    setFormState(createDefaultFormState())
    setAppliedFilters(createDefaultFormState())
    setPage(1)
  }

  const handlePageChange = (nextPage: number) => {
    setPage(Math.min(totalPages, Math.max(1, nextPage)))
  }

  const renderSkeleton = () => (
    <div className="grid gap-6 pb-20 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: PAGE_SIZE }).map((_, index) => (
        <div
          key={`skeleton-${index}`}
          className="animate-pulse rounded-3xl border border-white/60 bg-white p-6 shadow-[0_30px_70px_-34px_rgba(255,255,255,0.82)] backdrop-blur"
        >
          <div className="mb-4 flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-slate-100" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 rounded-full bg-slate-200" />
              <div className="h-3 w-1/3 rounded-full bg-slate-200" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="h-3 w-full rounded-full bg-slate-200" />
            <div className="h-3 w-3/4 rounded-full bg-slate-200" />
            <div className="h-24 w-full rounded-2xl bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  )

  const renderError = () => (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-destructive/10 bg-white p-10 text-center shadow-[0_32px_68px_-34px_rgba(255,255,255,0.82)]">
      <Users className="h-12 w-12 text-destructive" />
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">Không thể tải danh sách gia sư</h2>
        <p className="text-sm text-slate-600">
          {error instanceof Error
            ? error.message
            : "Đã xảy ra lỗi không xác định. Vui lòng thử lại."}
        </p>
      </div>
      <Button onClick={() => refetch()} className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
        <RefreshCw className="h-4 w-4" />
        Thử lại
      </Button>
    </div>
  )

  return (
    <>
      <main className="bg-[#fff7ed]">
        <section className="relative overflow-hidden pb-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.25),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.35),transparent_65%)]" />
          <div className="relative z-[1] pt-20">
            <section className="container mx-auto px-4 pb-20">
            <div className="relative mb-16 overflow-hidden rounded-[44px] border border-white/60 bg-white p-10 shadow-none">
              <div className="relative z-[1] grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
                <div className="relative overflow-hidden rounded-[36px] border border-white/60 bg-white p-8 shadow-none">
                  <div className="relative z-[1] flex flex-col gap-6">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-primary">
                      <span className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-4 py-1">
                        <Users className="h-3.5 w-3.5" />
                        Danh sách gia sư
                      </span>
                      <span className="inline-flex items-center gap-2 rounded-full bg-slate-100/50 px-4 py-1 text-orange-500">
                        <Sparkles className="h-3.5 w-3.5" />
                        Trải nghiệm cao cấp
                      </span>
                    </div>
                    <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                      Khám phá mạng lưới gia sư xuất sắc của <span className="bg-gradient-to-r from-primary to-orange-400 bg-clip-text text-transparent">Edufy</span>
                    </h1>
                    <p className="max-w-2xl text-sm text-slate-600 sm:text-base">
                      Lọc theo môn học, quỹ thời gian mong muốn và học phí để tìm người đồng hành phù hợp nhất cho hành trình học tập của bạn. Tất cả gia sư đều được Edufy xác minh thông tin trước khi xuất hiện tại đây.
                    </p>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <Link
                        href="/register"
                        className="group"
                      >
                        <Button className="w-full gap-2 rounded-2xl bg-primary px-6 py-3 text-primary-foreground shadow-[0_18px_32px_-20px_rgba(255,255,255,0.85)] transition-transform duration-200 group-hover:-translate-y-0.5 hover:bg-primary/90">
                          <Sparkles className="h-4 w-4" />
                          Đăng ký học thử
                        </Button>
                      </Link>
                      {/* <Link
                        href="/apply"
                        className="group"
                      >
                        <Button
                          variant="outline"
                          className="w-full gap-2 rounded-2xl border border-primary/40 bg-white px-6 py-3 text-primary shadow-[0_14px_28px_-22px_rgba(255,255,255,0.8)] transition-transform duration-200 hover:border-primary/50 hover:bg-primary/5 group-hover:-translate-y-0.5"
                        >
                          <Users className="h-4 w-4" />
                          Trở thành gia sư
                        </Button>
                      </Link> */}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      <div className="group relative overflow-hidden rounded-3xl border border-white/70 bg-white p-5 shadow-[0_28px_70px_-40px_rgba(255,255,255,0.78)] transition-transform duration-200 hover:-translate-y-1">
                        <div className="pointer-events-none absolute right-[-30px] top-[-30px] h-24 w-24 rounded-full bg-white blur-2xl transition group-hover:translate-y-4" />
                        <div className="relative z-[1] flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-primary shadow-[0_12px_28px_-18px_rgba(255,255,255,0.75)]">
                            <Users className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-lg font-semibold text-slate-900">2.000+ gia sư</p>
                            <p className="text-xs text-slate-500">Được Edufy kiểm duyệt kỹ càng</p>
                          </div>
                        </div>
                      </div>
                      <div className="group relative overflow-hidden rounded-3xl border border-white/70 bg-white p-5 shadow-[0_28px_70px_-40px_rgba(255,255,255,0.78)] transition-transform duration-200 hover:-translate-y-1">
                        <div className="pointer-events-none absolute -left-12 top-12 h-24 w-24 rounded-full bg-white blur-2xl transition group-hover:-translate-y-4" />
                        <div className="relative z-[1] flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-orange-500 shadow-[0_12px_28px_-18px_rgba(255,255,255,0.75)]">
                            <Star className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-lg font-semibold text-slate-900">Điểm 4.8/5</p>
                            <p className="text-xs text-slate-500">Phản hồi thực từ học viên</p>
                          </div>
                        </div>
                      </div>
                      <div className="group relative overflow-hidden rounded-3xl border border-white/70 bg-white p-5 shadow-[0_28px_70px_-40px_rgba(255,255,255,0.78)] transition-transform duration-200 hover:-translate-y-1">
                        <div className="pointer-events-none absolute right-[-20px] bottom-[-20px] h-24 w-24 rounded-full bg-white blur-2xl transition group-hover:translate-y-4" />
                        <div className="relative z-[1] flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-primary shadow-[0_12px_28px_-18px_rgba(255,255,255,0.75)]">
                            <Clock className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-lg font-semibold text-slate-900">24 giờ phản hồi</p>
                            <p className="text-xs text-slate-500">Tư vấn viên liên hệ nhanh chóng</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="relative overflow-hidden rounded-[34px] border border-white/60 bg-white p-8 text-sm text-slate-600 shadow-[0_26px_60px_-26px_rgba(255,255,255,0.88)]">
                  <div className="relative z-[1] space-y-4">
                    <p className="text-base font-semibold text-slate-900">
                      “Edufy cam kết mang tới trải nghiệm học tập cá nhân hoá với các gia sư tận tâm, sẵn sàng đồng hành cùng bạn ở mọi môn học.”
                    </p>
                    <p>
                      Chọn bộ lọc phù hợp ở bên trái để tìm kiếm nhanh chóng. Đặt lịch học chỉ với một cú nhấp chuột và nhận tư vấn miễn phí từ đội ngũ chuyên gia.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white px-3 py-1 text-primary">
                        <Sparkles className="h-3 w-3" />
                        Cam kết 1 kèm 1
                      </span>
                      <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3 py-1 text-orange-600">
                        <Star className="h-3 w-3" />
                        Lộ trình cá nhân hoá
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-10 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
              <aside className="lg:sticky lg:top-28">
                <div className="relative">
                  <div className="pointer-events-none absolute -left-8 top-0 hidden h-40 w-40 rounded-full bg-slate-200/40 blur-3xl lg:block" />
                  <div className="pointer-events-none absolute right-4 -bottom-16 hidden h-48 w-48 rounded-full bg-slate-200/40 blur-3xl lg:block" />
                  <div className="relative rounded-[34px] bg-white p-[1.5px] shadow-[0_30px_70px_-30px_rgba(255,255,255,0.92)]">
                    <form
                      onSubmit={handleApplyFilters}
                      className="relative overflow-hidden rounded-[32px] bg-white/95 px-6 py-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
                    >
                      <div className="pointer-events-none absolute -right-28 top-6 h-32 w-32 rounded-full bg-slate-200/25 blur-3xl" />
                      <div className="pointer-events-none absolute -left-24 bottom-0 h-40 w-40 rounded-full bg-slate-100/35 blur-3xl" />
                      <div className="relative z-[1] space-y-8">
                        <header className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-2">
                              <p className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.35em] text-primary">
                                <Sparkles className="h-4 w-4" />
                                Bộ lọc
                              </p>
                              <h2 className="text-xl font-semibold text-slate-900">Bộ lọc thông minh</h2>
                              <p className="text-xs text-slate-500">
                                Tuỳ chỉnh tiêu chí để tìm gia sư phù hợp nhất với mục tiêu học tập và ngân sách của bạn.
                              </p>
                            </div>
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-primary">
                              <SlidersHorizontal className="h-5 w-5" />
                            </div>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="flex items-center gap-2 rounded-2xl border border-primary/20 bg-white px-3 py-2 text-xs font-medium text-primary shadow-sm">
                              <Users className="h-4 w-4" />
                              Kết nối nhanh
                            </div>
                            <div className="flex items-center gap-2 rounded-2xl border border-orange-200 bg-white px-3 py-2 text-xs font-medium text-orange-500 shadow-sm">
                              <Coins className="h-4 w-4" />
                              Tối ưu học phí
                            </div>
                          </div>
                        </header>

                        <div className="space-y-6">
                          <div className="space-y-2">
                            <Label
                              htmlFor="name"
                              className="text-xs font-semibold text-slate-500"
                            >
                              Tên gia sư hoặc từ khoá
                            </Label>
                            <div className="relative">
                              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/60" />
                              <Input
                                id="name"
                                value={formState.name}
                                onChange={(event) => handleFormChange("name", event.target.value)}
                                placeholder="Ví dụ: Nguyễn Văn A, IELTS"
                                className="h-11 rounded-2xl border border-transparent bg-slate-50/80 pl-11 pr-4 text-sm text-slate-700 shadow-inner focus:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                              />
                            </div>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                              <Label
                                htmlFor="subjectId"
                                className="text-xs font-semibold text-slate-500"
                              >
                                Môn học
                              </Label>
                              <FilterSelect
                                id="subjectId"
                                value={formState.subjectId}
                                options={subjectFilterOptions}
                                onChange={(value) => handleFormChange("subjectId", value)}
                                placeholder="Tất cả môn"
                                icon={<BookOpen className="h-4 w-4 text-primary" />}
                                isLoading={isLoadingSubjects}
                                disabled={isLoadingSubjects}
                                errorText={isErrorSubjects ? "Không thể tải danh sách môn học" : undefined}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label
                                htmlFor="sortDir"
                                className="text-xs font-semibold text-slate-500"
                              >
                                Sắp xếp
                              </Label>
                              <FilterSelect
                                id="sortDir"
                                value={formState.sortDir}
                                options={SORT_OPTIONS}
                                onChange={(value) => handleFormChange("sortDir", value)}
                                placeholder="Chọn kiểu sắp xếp"
                                icon={<SlidersHorizontal className="h-4 w-4 text-primary" />}
                              />
                            </div>
                          </div>

                          <div className="space-y-3">
                            <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                              <Coins className="h-3.5 w-3.5 text-primary" />
                              Học phí dự kiến
                            </p>
                            <div className="grid gap-4 sm:grid-cols-2">
                              <Input
                                id="minPrice"
                                inputMode="numeric"
                                value={formState.minPrice}
                                onChange={(event) => handleFormChange("minPrice", event.target.value)}
                                placeholder="Tối thiểu (ví dụ: 150.000)"
                                className="h-11 rounded-2xl border border-transparent bg-slate-50/80 px-4 text-sm text-slate-700 shadow-inner focus:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                              />
                              <Input
                                id="maxPrice"
                                inputMode="numeric"
                                value={formState.maxPrice}
                                onChange={(event) => handleFormChange("maxPrice", event.target.value)}
                                placeholder="Tối đa (ví dụ: 450.000)"
                                className="h-11 rounded-2xl border border-transparent bg-slate-50/80 px-4 text-sm text-slate-700 shadow-inner focus:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <Button
                              type="submit"
                              disabled={Boolean(priceError) || isFetching}
                              className="flex-1 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
                            >
                              {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Filter className="h-4 w-4" />}
                              Áp dụng bộ lọc
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleResetFilters}
                              disabled={isFetching}
                              className="flex-1 border-slate-300 text-primary hover:bg-slate-50 sm:flex-none sm:px-6 cursor-pointer"
                            >
                              Đặt lại
                            </Button>
                          </div>
                          <p className="text-xs text-slate-400">
                            *Edufy sẽ ưu tiên hiển thị những gia sư phù hợp nhất dựa trên tiêu chí bạn vừa chọn.
                          </p>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
              </aside>

              <div className="flex flex-col gap-10">
                {isLoading ? (
                  renderSkeleton()
                ) : isError ? (
                  renderError()
                ) : tutors.length === 0 ? (
                  <div className="rounded-3xl border border-white/60 bg-white p-14 text-center shadow-[0_30px_70px_-34px_rgba(255,255,255,0.82)]">
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 shadow-sm">
                      <Search className="h-7 w-7 text-primary" />
                    </div>
                    <h2 className="text-2xl font-semibold text-slate-900">Chưa tìm thấy gia sư phù hợp</h2>
                    <p className="mt-3 text-sm text-slate-600">
                      Vui lòng thử lại với bộ lọc khác hoặc liên hệ đội ngũ tư vấn của Edufy để được hỗ trợ nhanh chóng.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/70 bg-white px-5 py-4 shadow-[0_24px_54px_-22px_rgba(255,255,255,0.78)]">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-primary shadow-[0_12px_28px_-18px_rgba(255,255,255,0.75)]">
                          <Users className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">Tìm thấy {total} gia sư phù hợp</p>
                          <p className="text-xs text-slate-500">Đang hiển thị {startItem} - {endItem} trong tổng số {total}.</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1 text-primary">
                          <Sparkles className="h-3 w-3" />
                          {selectedSubjectLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-orange-600">
                          <SlidersHorizontal className="h-3 w-3" />
                          {sortLabel}
                        </span>
                        {scheduleFilterLabel ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-slate-600">
                            <CalendarClock className="h-3 w-3" />
                            {scheduleFilterLabel}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-col gap-8 min-h-[720px]">
                      <div className="grid flex-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                        {tutors.map((tutor) => {
                          const displayName = formatName(tutor)
                          const initials = displayName
                            .split(/\s+/)
                            .filter(Boolean)
                            .map((part) => part[0]?.toUpperCase())
                            .slice(0, 2)
                            .join("") || "G"
                          const genderLabel = tutor.gender != null ? formatGender(tutor.gender) : null
                          const subscriptionRank = buildSubscriptionRank(tutor.subscriptionBoostWeight)
                          const isSavingFavourite = favouriteMutation.isPending && savingTutorId === tutor.id
                          const derivedFavourite = favouriteOverrides[tutor.id]
                          const isFavourite =
                            typeof derivedFavourite === "boolean"
                              ? derivedFavourite
                              : Boolean(tutor.saved)
                          return (
                            <Link
                              key={tutor.id}
                              href={`/tutor/${tutor.id}`}
                              className="group block focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
                              aria-label={`Xem chi tiết gia sư ${displayName}`}
                            >
                              <article className="relative flex h-full flex-col overflow-hidden rounded-[32px] border border-white/70 bg-white p-6 shadow-[0_28px_60px_-22px_rgba(255,255,255,0.85)] transition-transform duration-300 group-hover:-translate-y-2 group-hover:border-orange-300 group-hover:shadow-[0_36px_72px_-24px_rgba(255,255,255,0.88)]">
                                <div className="absolute inset-x-6 top-0 h-28 rounded-b-[40%] bg-gradient-to-b from-slate-100/50 via-transparent to-transparent" />
                              <div className="absolute -right-10 top-12 h-32 w-32 rounded-full bg-white/90 blur-3xl" />
                              <div className="absolute -left-12 bottom-0 h-24 w-24 rounded-full bg-white/80 blur-3xl" />
                              <div className="relative z-[1] flex h-full flex-col gap-5">
                                <div className="flex items-start gap-4">
                                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white text-xl font-semibold text-primary shadow-[0_15px_32px_-20px_rgba(255,255,255,0.8)] ring-1 ring-white/80">
                                    {tutor.avatar ? (
                                      <img
                                        src={tutor.avatar}
                                        alt={`Ảnh đại diện của ${displayName}`}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      initials
                                    )}
                                  </div>
                                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="min-w-0">
                                        <h3 className="truncate text-lg font-semibold text-slate-900" title={displayName}>
                                          {displayName}
                                        </h3>
                                        <div className="mt-2 flex flex-wrap gap-2">
                                          {(tutor.subjects && tutor.subjects.length > 0)
                                            ? tutor.subjects.map((subject) => (
                                              <span
                                                key={subject.id}
                                                className="inline-flex items-center rounded-full bg-slate-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-primary"
                                              >
                                                {subject.name}
                                              </span>
                                            ))
                                            : (
                                              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-slate-500">
                                                Đa môn
                                              </span>
                                            )}
                                        </div>
                                      </div>
                                      <div className="flex flex-wrap items-start justify-end gap-2">
                                        <span
                                          className={cn(
                                            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm",
                                            subscriptionRank.badgeClassName,
                                          )}
                                          title="Hạng hiển thị dựa trên gói đăng ký và điểm ưu tiên của gia sư."
                                        >
                                          <Crown className="h-3.5 w-3.5" />
                                          <span>{subscriptionRank.label}</span>
                                          <span className="text-[11px] font-medium opacity-75">{subscriptionRank.boostLabel}</span>
                                        </span>
                                        {typeof tutor.rating === "number" && (
                                          <div className="flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1 text-xs font-semibold text-orange-500">
                                            <Star className="h-3 w-3" />
                                            {tutor.rating.toFixed(1)}
                                          </div>
                                        )}
                                        <button
                                          type="button"
                                          className={cn(
                                            "inline-flex h-9 w-9 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer disabled:cursor-not-allowed",
                                            isFavourite
                                              ? "border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100"
                                              : "border-transparent bg-white text-slate-400 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-600",
                                          )}
                                          aria-pressed={isFavourite}
                                          aria-label={
                                            isFavourite
                                              ? `Bỏ gia sư ${displayName} khỏi danh sách yêu thích`
                                              : `Lưu gia sư ${displayName} vào danh sách yêu thích`
                                          }
                                          disabled={isSavingFavourite}
                                          onClick={(event) => {
                                            event.preventDefault()
                                            event.stopPropagation()
                                            handleToggleFavourite(tutor.id, isFavourite)
                                          }}
                                        >
                                          {isSavingFavourite ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                          ) : (
                                            <Heart
                                              className="h-4 w-4"
                                              fill={isFavourite ? "currentColor" : "none"}
                                            />
                                          )}
                                        </button>
                                      </div>
                                    </div>

                                    <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm leading-relaxed text-orange-900 shadow-[0_18px_36px_-28px_rgba(255,155,0,0.28)]">
                                      <p className="line-clamp-4">
                                        {tutor.description?.trim() || "Gia sư đang cập nhật nội dung giới thiệu chi tiết."}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <div className="grid gap-3 text-sm text-slate-600">
                                  <div className="flex items-center gap-2">
                                    <Coins className="h-4 w-4 text-emerald-500" />
                                    <span>
                                      <span className="font-semibold text-slate-800">Học phí:</span>{" "}
                                      {buildPriceLabel(tutor)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <MapPin className="h-4 w-4 text-slate-500" />
                                    <span>
                                      <span className="font-semibold text-slate-800">Khu vực:</span>{" "}
                                      {tutor.address?.trim() || "Toàn quốc"}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-4">
                                    {tutor.phoneNumber ? (
                                      <span className="flex items-center gap-2">
                                        <Phone className="h-4 w-4 text-primary" />
                                        {tutor.phoneNumber}
                                      </span>
                                    ) : null}
                                    {tutor.email ? (
                                      <span className="flex items-center gap-2">
                                        <Mail className="h-4 w-4 text-primary/70" />
                                        <span className="truncate" title={tutor.email}>
                                          {tutor.email}
                                        </span>
                                      </span>
                                    ) : null}
                                    {!tutor.phoneNumber && !tutor.email && (
                                      <span className="flex items-center gap-2 text-slate-500">
                                        <Phone className="h-4 w-4 text-primary" />
                                        Liên hệ Edufy để được kết nối.
                                      </span>
                                    )}
                                  </div>
                                  {genderLabel && (
                                    <div className="flex items-center gap-2">
                                      <Users className="h-4 w-4 text-orange-500" />
                                      <span>
                                        <span className="font-semibold text-slate-800">Giới tính:</span>{" "}
                                        {genderLabel}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white px-4 py-3 text-xs text-slate-500 shadow-[0_20px_48px_-32px_rgba(255,255,255,0.85)]">
                                  <span>Nhấn để xem lịch dạy chi tiết và đặt lịch học ngay.</span>
                                  <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 font-semibold text-primary transition group-hover:border-primary/40 group-hover:bg-primary/5">
                                    Xem chi tiết
                                  </span>
                                </div>
                              </div>
                            </article>
                          </Link>
                          )
                        })}
                      </div>

                      {showPaginationBar && (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/70 bg-white/95 px-6 py-4 shadow-[0_32px_68px_-34px_rgba(255,255,255,0.82)]">
                          <p className="text-sm text-slate-600">
                            Hiển thị {startItem} - {endItem} trong tổng số {total} gia sư
                          </p>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => handlePageChange(page - 1)}
                              disabled={page === 1 || isFetching}
                              className="gap-2 border-slate-300 text-primary hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                            >
                              <ArrowLeft className="h-4 w-4" />
                              Trang trước
                            </Button>
                            <span className="text-sm font-semibold text-slate-700">
                              Trang {page}/{totalPages}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => handlePageChange(page + 1)}
                              disabled={page >= totalPages || isFetching}
                              className="gap-2 border-slate-300 text-primary hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                            >
                              Trang sau
                              <ArrowRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                  </>
                )}
              </div>
            </div>
            </section>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default TutorPage
