"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, keepPreviousData } from "@tanstack/react-query"
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Heart,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  User2,
  Trash2,
} from "lucide-react"

import Footer from "@/src/component/Footer"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import FilterSelect, { type FilterSelectOption } from "@/src/component/ui/FilterSelect"
import favouriteService from "@/src/service/favourite"
import subjectService from "@/src/service/subject"
import type { FavouriteTutorItem, FavouriteTutorListResponse } from "@/src/type/favourite"
import type { Subject } from "@/src/type/subject"
import { toast } from "sonner"

const PAGE_SIZE = 10

type FilterState = {
  name: string
  subjectId: string
}

const createInitialFilter = (): FilterState => ({
  name: "",
  subjectId: "all",
})

const formatTutorName = (tutor: FavouriteTutorItem) => {
  const { firstName, lastName, username } = tutor
  const combined = [lastName, firstName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ")

  if (combined) {
    return combined
  }

  if (username) {
    return username
  }

  return "Gia sư Edufy"
}

const FavouriteTutorsPage = () => {
  const [filters, setFilters] = useState<FilterState>(() => createInitialFilter())
  const [draftFilters, setDraftFilters] = useState<FilterState>(() => createInitialFilter())
  const [page, setPage] = useState(1)
  const [removingTutorId, setRemovingTutorId] = useState<string | null>(null)

  const {
    data: subjects = [],
    isLoading: isLoadingSubjects,
    isError: isErrorSubjects,
  } = useQuery<Subject[]>({
    queryKey: ["favourite-subject-options"],
    queryFn: () => subjectService.getSubjects(),
    staleTime: 5 * 60 * 1000,
  })

  const subjectFilterOptions = useMemo<FilterSelectOption[]>(() => {
    const base: FilterSelectOption[] = [{ value: "all", label: "Tất cả môn học" }]
    subjects.forEach((subject) => {
      base.push({ value: subject.id, label: subject.name })
    })
    return base
  }, [subjects])

  const sanitisedFilters = useMemo(() => {
    return {
      name: filters.name.trim() || undefined,
      subjectId: filters.subjectId !== "all" ? filters.subjectId : undefined,
    }
  }, [filters])

  const {
    data,
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useQuery<FavouriteTutorListResponse>({
    queryKey: [
      "favourite-tutor-list",
      {
        page,
        ...sanitisedFilters,
      },
    ],
    queryFn: () =>
      favouriteService.getFavouriteTutors({
        page: page - 1,
        size: PAGE_SIZE,
        name: sanitisedFilters.name ?? null,
        subjectId: sanitisedFilters.subjectId ?? null,
      }),
    placeholderData: keepPreviousData,
  })

  const favourites = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = total > 0 ? Math.ceil(total / PAGE_SIZE) : 1
  const startItem = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const endItem = Math.min(page * PAGE_SIZE, total)

  const isEmpty = !isLoading && favourites.length === 0

  const removeFavouriteMutation = useMutation({
    mutationFn: async (tutorId: string) => {
      setRemovingTutorId(tutorId)
      return favouriteService.deleteFavouriteTutor(tutorId)
    },
    onSuccess: (response) => {
      const message = response.message?.trim() || "Đã xoá gia sư khỏi danh sách yêu thích."
      toast.success(message)
      void refetch()
    },
    onError: (error) => {
      const fallbackMessage = "Không thể xoá gia sư khỏi danh sách yêu thích. Vui lòng thử lại."
      const normalizedMessage = error.message ? error.message.trim() : ""
      toast.error(normalizedMessage || fallbackMessage)
    },
    onSettled: () => {
      setRemovingTutorId(null)
    },
  })

  const handleRemoveFavourite = (
    event: React.MouseEvent<HTMLButtonElement>,
    tutorId: string,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    removeFavouriteMutation.mutate(tutorId)
  }

  const handleApplyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFilters(draftFilters)
    setPage(1)
  }

  const handleResetFilters = () => {
    const initial = createInitialFilter()
    setDraftFilters(initial)
    setFilters(initial)
    setPage(1)
  }

  const renderCard = (tutor: FavouriteTutorItem) => {
    const displayName = formatTutorName(tutor)
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase())
      .slice(0, 2)
      .join("") || "E"

    return (
      <Link
        key={tutor.id}
        href={`/tutor/${tutor.id}`}
        className="group block h-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
      >
        <article className="relative flex h-full flex-col rounded-3xl border border-white/70 bg-white/95 p-6 shadow-[0_26px_60px_-30px_rgba(15,23,42,0.45)] transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_32px_70px_-28px_rgba(14,116,144,0.35)]">
          <button
            type="button"
            className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full border border-rose-100 bg-white/90 px-3 py-1 text-xs font-semibold text-rose-500 shadow-sm transition hover:bg-rose-50 disabled:cursor-not-allowed cursor-pointer"
            onClick={(event) => handleRemoveFavourite(event, tutor.id)}
            aria-label={`Xoá ${displayName} khỏi danh sách yêu thích`}
            disabled={removingTutorId === tutor.id}
          >
            {removingTutorId === tutor.id ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            {removingTutorId === tutor.id ? "Đang xoá" : "Xoá"}
          </button>
          <div className="mb-5 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-primary/20 text-xl font-semibold text-primary shadow-inner">
              {tutor.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={tutor.avatar} alt={`Ảnh đại diện của ${displayName}`} className="h-full w-full object-cover" />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-rose-500" />
                <span className="text-xs font-semibold uppercase tracking-[0.32em] text-rose-500">Yêu thích</span>
              </div>
              <h3 className="mt-2 truncate text-lg font-semibold text-slate-900" title={displayName}>
                {displayName}
              </h3>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                {tutor.description?.trim() || "Gia sư đang cập nhật mô tả chi tiết."}
              </p>
            </div>
          </div>

          <div className="mt-auto space-y-3 text-sm text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span className="font-semibold text-slate-800">Môn dạy:</span>
              {tutor.subjects.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {tutor.subjects.map((subject) => (
                    <span
                      key={subject.id}
                      className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-primary"
                    >
                      {subject.name}
                    </span>
                  ))}
                </div>
              ) : (
                <span>Đang cập nhật</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <User2 className="h-4 w-4 text-indigo-500" />
              <span className="font-semibold text-slate-800">Liên hệ:</span>
              <span className="text-slate-600">
                {tutor.phoneNumber?.trim() || "Chưa cập nhật số điện thoại"}
              </span>
              <span className="text-slate-400">•</span>
              <span className="truncate text-slate-600" title={tutor.email || undefined}>
                {tutor.email?.trim() || "Chưa cập nhật email"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-500" />
              <span className="font-semibold text-slate-800">Khu vực:</span>
              <span>{tutor.address?.trim() || "Toàn quốc"}</span>
            </div>

            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-yellow-500" />
              <span className="font-semibold text-slate-800">Điểm nổi bật:</span>
              <span>{typeof tutor.score === "number" ? tutor.score.toFixed(2) : "Đang cập nhật"}</span>
            </div>
          </div>
        </article>
      </Link>
    )
  }

  return (
    <>
      <main className="bg-gradient-to-b from-slate-50 via-white to-white">
        <section className="mx-auto max-w-6xl px-4 pb-28 pt-16 sm:px-6 lg:px-8">
          <header className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.4em] text-primary">
              <Heart className="h-3 w-3" />
              Danh sách yêu thích
            </span>
            <h1 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
              Gia sư bạn đã lưu lại
            </h1>
            <p className="mt-3 text-base text-slate-500 sm:text-lg">
              Theo dõi những gia sư ưng ý và nhanh chóng đặt lịch học khi sẵn sàng.
            </p>
          </header>

          <section className="mt-12 rounded-[28px] border border-white/80 bg-white/95 p-8 shadow-[0_36px_80px_-48px_rgba(15,23,42,0.35)] backdrop-blur">
            <form className="grid gap-6 lg:grid-cols-3" onSubmit={handleApplyFilters}>
              <div className="lg:col-span-2">
                <Label htmlFor="favourite-search" className="text-slate-600">
                  Tìm theo tên gia sư
                </Label>
                <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/20">
                  <Search className="h-4 w-4 text-slate-400" />
                  <Input
                    id="favourite-search"
                    value={draftFilters.name}
                    onChange={(event) => setDraftFilters((prev) => ({ ...prev, name: event.target.value }))}
                    placeholder="Nhập tên gia sư hoặc từ khoá..."
                    className="h-auto border-0 px-0 text-base text-slate-700 placeholder:text-slate-400 focus-visible:ring-0"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="favourite-subject" className="text-slate-600">
                  Lọc theo môn học
                </Label>
                <FilterSelect
                  id="favourite-subject"
                  value={draftFilters.subjectId}
                  options={subjectFilterOptions}
                  onChange={(value) =>
                    setDraftFilters((prev) => ({
                      ...prev,
                      subjectId: value,
                    }))
                  }
                  placeholder="Tất cả môn học"
                  disabled={isLoadingSubjects}
                  isLoading={isLoadingSubjects}
                  errorText={isErrorSubjects ? "Không thể tải danh sách môn học. Vui lòng thử lại." : undefined}
                  emptyText="Không có môn học phù hợp."
                  icon={<BookOpen className="h-4 w-4 text-primary" />}
                />
                {isLoadingSubjects ? (
                  <p className="text-xs text-slate-500">Đang tải môn học yêu thích gần đây...</p>
                ) : isErrorSubjects ? (
                  <p className="text-xs text-rose-500">Không thể tải danh sách môn học. Vui lòng thử lại.</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3 lg:col-span-3">
                <Button
                  type="submit"
                  className="flex-1 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 sm:flex-none sm:px-6"
                  disabled={isFetching}
                >
                  {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <SlidersHorizontal className="h-4 w-4" />}
                  Áp dụng bộ lọc
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 border-slate-300 text-primary hover:bg-slate-50 sm:flex-none sm:px-6"
                  onClick={handleResetFilters}
                  disabled={isFetching}
                >
                  Xoá bộ lọc
                </Button>
              </div>
            </form>
          </section>

          <section className="mt-16 space-y-8">
            {isLoading ? (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    // eslint-disable-next-line react/no-array-index-key
                    key={index}
                    className="h-64 animate-pulse rounded-3xl border border-white/70 bg-slate-50"
                  >
                    <div className="h-full rounded-3xl bg-gradient-to-br from-white via-slate-100 to-white opacity-80" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="rounded-3xl border border-rose-100 bg-rose-50 p-10 text-center text-rose-600 shadow-[0_32px_80px_-48px_rgba(190,18,60,0.3)]">
                <p className="text-lg font-semibold">Không thể tải danh sách yêu thích</p>
                <p className="mt-2 text-sm text-rose-500">{error instanceof Error ? error.message : "Đã xảy ra lỗi không xác định."}</p>
              </div>
            ) : isEmpty ? (
              <div className="rounded-[32px] border border-dashed border-primary/30 bg-primary/5 p-16 text-center text-primary">
                <Heart className="mx-auto h-12 w-12" />
                <h2 className="mt-6 text-2xl font-semibold">Bạn chưa lưu gia sư nào</h2>
                <p className="mt-3 text-sm text-primary/80">
                  Khám phá danh sách gia sư và nhấn lưu để dễ dàng xem lại tại đây.
                </p>
                <Button asChild className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90">
                  <Link href="/tutor">Quay lại danh sách gia sư</Link>
                </Button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/70 bg-white px-6 py-4 shadow-[0_32px_68px_-34px_rgba(15,23,42,0.2)]">
                  <div className="flex items-center gap-3 text-sm text-slate-600">
                    <BookOpen className="h-5 w-5 text-primary" />
                    <span>
                      Hiển thị {startItem} - {endItem} trong tổng số {total} gia sư yêu thích
                    </span>
                  </div>
                  <div className="text-xs font-medium uppercase tracking-[0.4em] text-slate-400">
                    Trang {page}/{totalPages}
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {favourites.map((tutor) => renderCard(tutor))}
                </div>

                {totalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/70 bg-white px-6 py-4 shadow-[0_32px_68px_-34px_rgba(15,23,42,0.18)]">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                      disabled={page === 1 || isFetching}
                      className="gap-2 border-slate-300 text-primary hover:bg-slate-50 disabled:opacity-60"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Trang trước
                    </Button>
                    <div className="text-sm font-semibold text-slate-700">Trang {page}/{totalPages}</div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                      disabled={page >= totalPages || isFetching}
                      className="gap-2 border-slate-300 text-primary hover:bg-slate-50 disabled:opacity-60"
                    >
                      Trang sau
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default FavouriteTutorsPage
