"use client"

import { useMemo, useState } from "react"
import {
  Loader2,
  Search,
  SlidersHorizontal,
  Download,
  Eye,
  ClipboardCheck,
  RefreshCcw,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import Button from "@/src/component/admin/ui/button/Button"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import TutorStatusDialog from "@/src/component/admin/tutor/TutorStatusDialog"
import dayjs from "dayjs"
import {
  SUBSCRIPTION_STATUS_LABELS,
  SUBSCRIPTION_STATUS_OPTIONS,
  TUTOR_STATUS_BADGE_COLORS,
  TUTOR_STATUS_LABELS,
  TUTOR_STATUS_OPTIONS,
  formatDateTime,
} from "@/src/component/admin/tutor/tutor-helpers"
import { useAdminTutorList, useExportTutors } from "@/src/hook/admin/useTutors"
import { useAdminSubscriptionPlanList } from "@/src/hook/admin/useSubscriptionPlans"
import subjectService from "@/src/service/subject"
import BaseDateRangePicker from "@/src/component/common/BaseDateRangePicker"
import type {
  AdminTutorStatus,
  AdminTutorSubscriptionStatus,
  AdminTutorSummary,
} from "@/src/type/admin/tutor"
import useDebounce from "@/src/hook/useDebounce"

type TriState = "ALL" | "YES" | "NO"

type FilterDraftState = {
  statuses: AdminTutorStatus[]
  subjectIds: string[]
  verified: TriState
  ratingFrom: string
  ratingTo: string
  createdFrom: dayjs.Dayjs | null
  createdTo: dayjs.Dayjs | null
  subscriptionStatuses: AdminTutorSubscriptionStatus[]
  planIds: string[]
}

const defaultFilters: FilterDraftState = {
  statuses: [],
  subjectIds: [],
  verified: "ALL",
  ratingFrom: "",
  ratingTo: "",
  createdFrom: null,
  createdTo: null,
  subscriptionStatuses: [],
  planIds: [],
}

const sortOptions = [
  { value: "createdDate,desc", label: "Mới nhất" },
  { value: "createdDate,asc", label: "Cũ nhất" },
  { value: "lastModifiedDate,desc", label: "Cập nhật gần nhất" },
  { value: "lastModifiedDate,asc", label: "Cập nhật lâu nhất" },
  { value: "firstName,asc", label: "Tên A-Z" },
  { value: "firstName,desc", label: "Tên Z-A" },
  { value: "status,asc", label: "Trạng thái (A-Z)" },
  { value: "averageRating,desc", label: "Rating cao → thấp" },
  { value: "averageRating,asc", label: "Rating thấp → cao" },
  { value: "subscriptionBoostWeight,desc", label: "Ưu tiên boost cao → thấp" },
]

const pageSizeOptions = [10, 20, 50]

const toNumberOrNull = (value: string): number | null => {
  if (!value.trim()) {
    return null
  }
  const numeric = Number(value)
  return Number.isNaN(numeric) ? null : numeric
}

const toIsoOrNull = (value: dayjs.Dayjs | null): string | null => {
  if (!value || !value.isValid()) {
    return null
  }
  return value.toISOString()
}

const toBooleanFilter = (value: TriState): boolean | null => {
  if (value === "YES") {
    return true
  }
  if (value === "NO") {
    return false
  }
  return null
}

const countActiveFilters = (filters: FilterDraftState) => {
  let count = 0
  if (filters.statuses.length > 0) count += 1
  if (filters.subjectIds.length > 0) count += 1
  if (filters.subscriptionStatuses.length > 0) count += 1
  if (filters.verified !== "ALL") count += 1
  if (filters.ratingFrom.trim()) count += 1
  if (filters.ratingTo.trim()) count += 1
  if (filters.createdFrom) count += 1
  if (filters.createdTo) count += 1
  if (filters.planIds.length > 0) count += 1
  return count
}

const formatRating = (tutor: AdminTutorSummary) => {
  if (typeof tutor.averageRating !== "number") {
    return "—"
  }
  const rating = tutor.averageRating.toFixed(1)
  if (typeof tutor.reviewCount === "number" && tutor.reviewCount > 0) {
    return `${rating} ★ (${tutor.reviewCount})`
  }
  return `${rating} ★`
}

const buildRangeLabel = (page: number, size: number, total: number, currentCount: number) => {
  if (total === 0) {
    return "Không có dữ liệu"
  }
  const start = page * size + 1
  const end = page * size + currentCount
  return `Hiển thị ${start} - ${end} trên ${total} gia sư`
}

const TutorListView = () => {
  const router = useRouter()
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState("createdDate,desc")
  const [searchInput, setSearchInput] = useState("")
  const [filterDraft, setFilterDraft] = useState<FilterDraftState>(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState<FilterDraftState>(defaultFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [statusDialogTutor, setStatusDialogTutor] = useState<AdminTutorSummary | null>(null)
  const debouncedSearch = useDebounce(searchInput, 500)

  const { data: subjects = [], isLoading: isLoadingSubjects } = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: () => subjectService.getSubjects(),
  })
  const { data: subscriptionPlans, isLoading: isLoadingPlans } = useAdminSubscriptionPlanList({
    page: 0,
    size: 50,
    sort: "name,asc",
  })

  const queryParams = useMemo(
    () => ({
      page,
      size: pageSize,
      sort,
      search: debouncedSearch.trim() || undefined,
      statuses: appliedFilters.statuses,
      subjectIds: appliedFilters.subjectIds,
      verified: toBooleanFilter(appliedFilters.verified),
      ratingFrom: toNumberOrNull(appliedFilters.ratingFrom),
      ratingTo: toNumberOrNull(appliedFilters.ratingTo),
      createdFrom: toIsoOrNull(appliedFilters.createdFrom) ?? undefined,
      createdTo: toIsoOrNull(appliedFilters.createdTo) ?? undefined,
      subscriptionStatuses: appliedFilters.subscriptionStatuses,
      planIds: appliedFilters.planIds,
    }),
    [appliedFilters, debouncedSearch, page, pageSize, sort],
  )

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminTutorList(queryParams)
  const exportTutorsMutation = useExportTutors()

  const plans = subscriptionPlans?.content ?? []
  const tutors = data?.content ?? []
  const totalItems = data?.totalElements ?? 0
  const activeFilterCount = countActiveFilters(appliedFilters)
  const sortPickerOptions: PickerOption[] = useMemo(
    () => sortOptions.map((option) => ({ value: option.value, label: option.label })),
    [],
  )
  const statusPickerOptions: PickerOption[] = useMemo(
    () => (TUTOR_STATUS_OPTIONS as { value: AdminTutorStatus; label: string }[]).map((item) => ({
      value: item.value,
      label: item.label,
    })),
    [],
  )
  const verifiedOptions: PickerOption[] = useMemo(
    () => [
      { value: "ALL", label: "Tất cả" },
      { value: "YES", label: "Đã xác minh" },
      { value: "NO", label: "Chưa xác minh" },
    ],
    [],
  )
  const subscriptionStatusOptions: PickerOption[] = useMemo(
    () => SUBSCRIPTION_STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label })),
    [],
  )
  const planOptions: PickerOption[] = useMemo(
    () =>
      plans.map((plan) => ({
        value: plan.id,
        label: plan.name ?? plan.code ?? plan.id,
      })),
    [plans],
  )
  const subjectOptions: PickerOption[] = useMemo(
    () =>
      subjects.map((subject) => ({
        value: subject.id,
        label: subject.title ?? subject.name ?? subject.id,
      })),
    [subjects],
  )

  const handleApplyFilters = () => {
    setAppliedFilters(filterDraft)
    setPage(0)
  }

  const handleResetFilters = () => {
    setFilterDraft(defaultFilters)
    setAppliedFilters(defaultFilters)
    setPage(0)
  }

  const handlePageChange = (nextPage: number) => {
    setPage(Math.max(0, nextPage - 1))
  }

  const handleExport = async () => {
    try {
      await exportTutorsMutation.mutateAsync(queryParams)
    } catch {
      // exportFile handles user messaging
    }
  }

  const handleRefresh = async () => {
    setPage(0)
    await refetch()
  }

  return (
    <>
      <ComponentCard
        title="Danh sách gia sư"
        desc="Theo dõi hoạt động, bộ môn và trạng thái của từng gia sư. Dùng bộ lọc để tìm nhanh người cần xử lý."
      >
        <section className="space-y-6">
          <div className="rounded-3xl border border-slate-100 bg-slate-50/60 p-5 shadow-inner dark:border-white/5 dark:bg-white/[0.02]">
            <div className="grid gap-4 lg:grid-cols-[1.6fr_auto] lg:items-center">
              <div className="flex flex-col gap-3 md:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(event) => {
                      setSearchInput(event.target.value)
                      setPage(0)
                    }}
                    placeholder="Tìm theo tên, email, số điện thoại..."
                    className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-9 pr-4 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-96">
                  <PickerDropdown
                    label="Sắp xếp"
                    options={sortPickerOptions}
                    value={sort}
                    onChange={(next) => {
                      if (typeof next === "string") {
                        setSort(next)
                        setPage(0)
                      }
                    }}
                    searchable={false}
                  />
                  <PickerDropdown
                    label="Số dòng/trang"
                    options={pageSizeOptions.map((size) => ({ value: String(size), label: `${size} dòng` }))}
                    value={String(pageSize)}
                    onChange={(next) => {
                      if (typeof next === "string") {
                        setPageSize(Number(next))
                        setPage(0)
                      }
                    }}
                    searchable={false}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={handleRefresh}
                  className="rounded-2xl border-slate-200 bg-white text-slate-700"
                  disabled={isFetching}
                >
                  <RefreshCcw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                  Làm mới
                </Button>
                {isFetching && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-primary shadow-sm">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Đang tải...
                  </div>
                )}
                <Button
                  variant="outline"
                  onClick={handleExport}
                  disabled={exportTutorsMutation.isPending}
                  className="rounded-2xl border-slate-200 bg-white text-slate-700"
                >
                  {exportTutorsMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang xuất...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Xuất Excel
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowFilters((current) => !current)}
                  className="rounded-2xl border-slate-200 bg-white text-slate-700"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Bộ lọc
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                      {activeFilterCount}
                    </span>
                  )}
                </Button>
              </div>
            </div>
            {showFilters && (
              <div className="mt-5 space-y-4 rounded-2xl border border-slate-100 bg-white/60 p-4 shadow-inner">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <PickerDropdown
                    label="Trạng thái"
                    options={statusPickerOptions}
                    value={filterDraft.statuses}
                    onChange={(next) => {
                      if (Array.isArray(next)) {
                        setFilterDraft((prev) => ({ ...prev, statuses: next as AdminTutorStatus[] }))
                      }
                    }}
                    multiple
                    placeholder="Chọn trạng thái"
                  />
                  <PickerDropdown
                    label="Xác minh"
                    options={verifiedOptions}
                    value={filterDraft.verified}
                    onChange={(next) => {
                      if (typeof next === "string") {
                        setFilterDraft((prev) => ({ ...prev, verified: next as TriState }))
                      }
                    }}
                    searchable={false}
                    placeholder="Tất cả"
                  />
                  <PickerDropdown
                    label="Trạng thái gói"
                    options={subscriptionStatusOptions}
                    value={filterDraft.subscriptionStatuses}
                    onChange={(next) => {
                      if (Array.isArray(next)) {
                        setFilterDraft((prev) => ({
                          ...prev,
                          subscriptionStatuses: next as AdminTutorSubscriptionStatus[],
                        }))
                      }
                    }}
                    multiple
                    placeholder="Chọn trạng thái gói"
                  />
                  <PickerDropdown
                    label="Gói đăng ký"
                    options={planOptions}
                    value={filterDraft.planIds}
                    onChange={(next) => {
                      if (Array.isArray(next)) {
                        setFilterDraft((prev) => ({ ...prev, planIds: next }))
                      }
                    }}
                    multiple
                    placeholder="Chọn gói"
                    disabled={isLoadingPlans}
                  />
                  <PickerDropdown
                    label="Môn giảng dạy"
                    options={subjectOptions}
                    value={filterDraft.subjectIds}
                    onChange={(next) => {
                      if (Array.isArray(next)) {
                        setFilterDraft((prev) => ({ ...prev, subjectIds: next }))
                      }
                    }}
                    multiple
                    placeholder="Chọn môn"
                    disabled={isLoadingSubjects}
                  />
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <p className="text-sm font-semibold text-slate-700">Điểm đánh giá & Ngày tạo</p>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="number"
                        min={0}
                        max={5}
                        step={0.1}
                        placeholder="Từ"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none"
                        value={filterDraft.ratingFrom}
                        onChange={(event) => setFilterDraft((prev) => ({ ...prev, ratingFrom: event.target.value }))}
                      />
                      <input
                        type="number"
                        min={0}
                        max={5}
                        step={0.1}
                        placeholder="Đến"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none"
                        value={filterDraft.ratingTo}
                        onChange={(event) => setFilterDraft((prev) => ({ ...prev, ratingTo: event.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ngày tạo</p>
                      <BaseDateRangePicker
                        value={[filterDraft.createdFrom, filterDraft.createdTo]}
                        onChange={(range: [dayjs.Dayjs | null, dayjs.Dayjs | null]) =>
                          setFilterDraft((prev) => ({
                            ...prev,
                            createdFrom: range[0],
                            createdTo: range[1],
                          }))
                        }
                        allowClear
                        className="w-full"
                        size="middle"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-dashed border-slate-200 pt-4 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
                  <p>Sử dụng bộ lọc để tinh chỉnh danh sách theo nhu cầu quản trị.</p>
                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="rounded-2xl border-slate-200 bg-white text-slate-700"
                      onClick={handleResetFilters}
                    >
                      Đặt lại
                    </Button>
                    <Button className="rounded-2xl bg-primary text-white hover:bg-primary/90" onClick={handleApplyFilters}>
                      Áp dụng lọc
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-100 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.01]">
            <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-4 text-sm text-slate-600 dark:border-white/10 md:flex-row md:items-center md:justify-between">
              <p>
                {buildRangeLabel(page, pageSize, totalItems, tutors.length)}
              </p>
              <p className="text-slate-400">
                Sắp xếp theo: <span className="font-medium text-slate-600">{sortOptions.find((option) => option.value === sort)?.label}</span>
              </p>
            </div>

            <div className="max-w-full overflow-x-auto">
              <Table className="min-w-[1000px] divide-y divide-slate-100 dark:divide-white/5">
                <TableHeader className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <TableRow>
                    <TableCell isHeader className="px-6 py-3 text-left">Gia sư</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Liên hệ</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Trạng thái</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Xác minh</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Boost / Gói</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Rating / Môn</TableCell>
                    {/* <TableCell isHeader className="px-6 py-3 text-left">Thời gian</TableCell> */}
                    <TableCell isHeader className="px-6 py-3 text-right">Thao tác</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="px-6 py-12 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          Đang tải danh sách gia sư...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : isError ? (
                    <TableRow>
                      <TableCell colSpan={8} className="px-6 py-12 text-center text-red-500">
                        <div className="space-y-3">
                          <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu."}</p>
                          <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                            Thử lại
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : tutors.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="px-6 py-12 text-center text-slate-500">
                        Không tìm thấy gia sư phù hợp với điều kiện lọc.
                      </TableCell>
                    </TableRow>
                  ) : (
                    tutors.map((tutor) => (
                      <TableRow key={tutor.id} className="border-b border-slate-50 last:border-0 dark:border-white/5">
                        <TableCell className="px-6 py-4 text-sm text-slate-800">
                          <p className="font-semibold text-slate-900">
                            {(tutor.lastName ?? "") + " " + (tutor.firstName ?? "")}
                          </p>
                          <p className="text-xs text-slate-500">ID: {tutor.id}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-700">
                          <p>{tutor.email ?? "Chưa cập nhật"}</p>
                          <p className="text-xs text-slate-500">{tutor.phoneNumber ?? "Chưa có số"}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <Badge variant="light" color={TUTOR_STATUS_BADGE_COLORS[tutor.status]}>
                            {TUTOR_STATUS_LABELS[tutor.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <Badge variant="light" color={tutor.verified ? "success" : "warning"}>
                            {tutor.verified ? "Đã xác minh" : "Chưa xác minh"}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-700">
                          {typeof tutor.subscriptionBoostWeight === "number" && (
                            <p className="text-xs text-slate-600">Boost: {tutor.subscriptionBoostWeight}</p>
                          )}
                          {tutor.currentSubscription ? (
                            <div className="mt-1 space-y-1 text-xs text-slate-600">
                              <p>{SUBSCRIPTION_STATUS_LABELS[tutor.currentSubscription.status]}</p>
                              {tutor.currentSubscription.planId && <p>Plan: {tutor.currentSubscription.planId}</p>}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Chưa đăng ký gói</p>
                          )}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-700">
                          <p>{formatRating(tutor)}</p>
                          {tutor.subjects.length > 0 ? (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {tutor.subjects.slice(0, 2).map((subject) => (
                                <Badge key={subject.id} variant="light" color="light" size="sm">
                                  {subject.title ?? subject.name}
                                </Badge>
                              ))}
                              {tutor.subjects.length > 2 && (
                                <Badge variant="light" color="dark" size="sm">
                                  +{tutor.subjects.length - 2}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">Chưa phân môn</p>
                          )}
                        </TableCell>
                        {/* <TableCell className="px-6 py-4 text-sm text-slate-700">
                          <p>Tạo: {formatDateTime(tutor.createdDate)}</p>
                          <p className="text-xs text-slate-500">Sửa: {formatDateTime(tutor.lastModifiedDate)}</p>
                        </TableCell> */}
                        <TableCell className="px-6 py-4 text-right">
                          <div className="flex flex-col items-end gap-2">
                            <Button
                              size="sm"
                              onClick={() => router.push(`/admin/tutors/${tutor.id}`)}
                              variant="outline"
                              className="rounded-xl border-orange-200 text-orange-700 hover:bg-orange-50"
                              startIcon={<Eye className="h-4 w-4" />}
                            >
                              Xem chi tiết
                            </Button>
                            {/* <Button
                              size="sm"
                              className="rounded-xl bg-primary text-white hover:bg-orange-500"
                              startIcon={<Pencil className="h-4 w-4" />}
                              onClick={() => setStatusDialogTutor(tutor)}
                            >
                              Cập nhật trạng thái
                            </Button> */}
                            <Button
                              size="sm"
                              variant="outline"
                              className="rounded-xl border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100"
                              startIcon={<ClipboardCheck className="h-4 w-4" />}
                              onClick={() => router.push(`/admin/tutors/${tutor.id}/completed-sessions`)}
                            >
                              Đối soát buổi học
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
            <p>{buildRangeLabel(page, pageSize, totalItems, tutors.length)}</p>
            {totalItems > 0 && (
              <Pagination
                currentPage={page + 1}
                totalPages={Math.max(1, data?.totalPages ?? 1)}
                onPageChange={handlePageChange}
              />
            )}
          </div>
        </section>
      </ComponentCard>

      <TutorStatusDialog
        tutorId={statusDialogTutor?.id ?? ""}
        currentStatus={statusDialogTutor?.status ?? "PENDING"}
        currentBannedUntil={statusDialogTutor?.bannedUntil ?? null}
        isOpen={Boolean(statusDialogTutor)}
        onClose={() => setStatusDialogTutor(null)}
      />
    </>
  )
}

export default TutorListView
