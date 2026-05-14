"use client"

import { useMemo, useState } from "react"
import { type Dayjs } from "dayjs"
import { Loader2, RefreshCcw, RotateCcw, Search, SlidersHorizontal } from "lucide-react"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import BaseDateRangePicker from "@/src/component/common/BaseDateRangePicker"
import { useAdminFeedbacks } from "@/src/hook/admin/useFeedbacks"
import { useAdminTutorList } from "@/src/hook/admin/useTutors"
import { useAdminStudentList } from "@/src/hook/admin/useStudents"
import type { AdminFeedbackSearchParams } from "@/src/type/admin/feedback"

const SORT_OPTIONS = [
  { label: "Mới nhất", value: "createdDate,desc" },
  { label: "Cũ nhất", value: "createdDate,asc" },
  { label: "Sao cao → thấp", value: "star,desc" },
  { label: "Sao thấp → cao", value: "star,asc" },
]

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

const RatingPill = ({ star }: { star: number }) => (
  <Badge variant="light" color={star >= 4 ? "success" : star >= 3 ? "info" : "warning"}>
    {star.toFixed(1)} ★
  </Badge>
)

const MetricCard = ({ label, value, emphasis = false }: { label: string; value: string | number; emphasis?: boolean }) => (
  <div className={`rounded-2xl border border-slate-100 bg-white p-4 shadow-sm ${emphasis ? "border-orange-200 bg-orange-50/60" : ""}`}>
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
  </div>
)

const TutorMetricList = ({
  title,
  items,
  getDisplayName,
}: {
  title: string
  items: Array<{ tutorId: string; tutorName?: string; average: number; total: number; goodCount: number; badCount: number }>
  getDisplayName?: (id: string, fallback?: string) => string
}) => (
  <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <Badge variant="light" color="light">
        Top {items.length}
      </Badge>
    </div>
    {items.length === 0 ? (
      <p className="text-sm text-slate-500">Chưa có dữ liệu.</p>
    ) : (
      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.tutorId} className="flex items-center justify-between rounded-xl border border-slate-50 px-3 py-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {getDisplayName ? getDisplayName(item.tutorId, item.tutorName) : item.tutorName || item.tutorId}
              </p>
              <p className="text-xs text-slate-500">
                {item.total} feedback • Tốt: {item.goodCount} • Xấu: {item.badCount}
              </p>
            </div>
            <RatingPill star={item.average} />
          </div>
        ))}
      </div>
    )}
  </div>
)

const FeedbackTable = () => {
  const [keyword, setKeyword] = useState("")
  const [tutorId, setTutorId] = useState("")
  const [studentId, setStudentId] = useState("")
  const [minStar, setMinStar] = useState("")
  const [maxStar, setMaxStar] = useState("")
  const [createdRange, setCreatedRange] = useState<[Dayjs | null, Dayjs | null]>([null, null])
  const [sort, setSort] = useState<string>(SORT_OPTIONS[0].value)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [showFilters, setShowFilters] = useState(false)

  const tutorOptions = useAdminTutorList({ page: 0, size: 500, sort: "firstName,asc" })
  const studentOptions = useAdminStudentList({ page: 0, size: 50, sort: "firstName,asc" })
  const tutorNameMap = useMemo(() => {
    const map: Record<string, string> = {}
    ;(tutorOptions.data?.content ?? []).forEach((tutor) => {
      const fullName = `${tutor.firstName ?? ""} ${tutor.lastName ?? ""}`.trim()
      map[tutor.id] = fullName || tutor.email || tutor.id
    })
    return map
  }, [tutorOptions.data?.content])
  const tutorDropdownOptions: PickerOption[] = useMemo(
    () =>
      (tutorOptions.data?.content ?? []).map((tutor) => {
        const fullName = `${tutor.firstName ?? ""} ${tutor.lastName ?? ""}`.trim() || tutor.id
        const contact = tutor.email ?? tutor.id
        return { value: tutor.id, label: `${fullName} (${contact})` }
      }),
    [tutorOptions.data?.content],
  )
  const studentDropdownOptions: PickerOption[] = useMemo(
    () =>
      (studentOptions.data?.content ?? []).map((student) => {
        const fullName = `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() || student.id
        const contact = student.email ?? student.id
        return { value: student.id, label: `${fullName} (${contact})` }
      }),
    [studentOptions.data?.content],
  )
  const sortDropdownOptions: PickerOption[] = useMemo(
    () => SORT_OPTIONS.map((option) => ({ value: option.value, label: option.label })),
    [],
  )

  const params: AdminFeedbackSearchParams = useMemo(
    () => ({
      keyword: keyword.trim() || undefined,
      tutorId: tutorId.trim() || undefined,
      studentId: studentId.trim() || undefined,
      minStar: minStar ? Number(minStar) : undefined,
      maxStar: maxStar ? Number(maxStar) : undefined,
      createdFrom: createdRange[0]?.startOf("day").toISOString(),
      createdTo: createdRange[1]?.endOf("day").toISOString(),
      sort,
      page,
      size,
    }),
    [createdRange, keyword, maxStar, minStar, page, size, sort, studentId, tutorId],
  )

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminFeedbacks(params)

  const feedbacks = data?.page.content ?? []
  const totalPages = Math.max(1, data?.page.totalPages ?? 1)

  const resetFilters = () => {
    setKeyword("")
    setTutorId("")
    setStudentId("")
    setMinStar("")
    setMaxStar("")
    setCreatedRange([null, null])
    setSort(SORT_OPTIONS[0].value)
    setPage(0)
    setSize(10)
    setShowFilters(false)
    void refetch()
  }

  const handleRefresh = () => {
    setPage(0)
    void refetch()
  }

  // const handleRefresh = () => {
  //   setPage(0)
  //   void refetch()
  // }

  const activeFilterCount =
    (tutorId ? 1 : 0) +
    (studentId ? 1 : 0) +
    (minStar ? 1 : 0) +
    (maxStar ? 1 : 0) +
    (createdRange[0] ? 1 : 0) +
    (createdRange[1] ? 1 : 0) +
    (sort !== SORT_OPTIONS[0].value ? 1 : 0)

  return (
    <div className="space-y-6">
      <ComponentCard title="Tổng quan feedback" desc="Thống kê nhanh theo tiêu chí hiện tại.">
        <div className="grid gap-4 md:grid-cols-4">
          <MetricCard label="Tổng feedback" value={data?.summary.total ?? 0} />
          <MetricCard label="Feedback tốt" value={data?.summary.goodCount ?? 0} />
          <MetricCard label="Feedback xấu" value={data?.summary.badCount ?? 0} />
          <MetricCard label="Rating trung bình" value={(data?.summary.average ?? 0).toFixed(2)} emphasis />
        </div>
      </ComponentCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <TutorMetricList
          title="Gia sư được khen nhiều"
          items={data?.topPositiveTutors ?? []}
          getDisplayName={(id, fallback) => fallback || tutorNameMap[id] || id}
        />
        <TutorMetricList
          title="Gia sư nhiều phản hồi xấu"
          items={data?.topNegativeTutors ?? []}
          getDisplayName={(id, fallback) => fallback || tutorNameMap[id] || id}
        />
      </div>

      <div className="grid gap-4">
        <ComponentCard title="Danh sách feedback" desc="Lọc, tìm kiếm và theo dõi feedback của học viên.">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-center">
              <div className="relative h-11 w-full max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={keyword}
                  onChange={(event) => {
                    setKeyword(event.target.value)
                    setPage(0)
                  }}
                  className="h-11 w-full rounded-lg border border-gray-200 pl-9 pr-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Tìm nội dung hoặc username"
                />
              </div>
              {(keyword || activeFilterCount > 0) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="self-start rounded-full border-slate-200 bg-white px-4 text-slate-700 hover:border-primary/40 hover:text-primary"
                  onClick={resetFilters}
                >
                  <RotateCcw className="h-4 w-4" />
                  Đặt lại
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters((prev) => !prev)}
                className="rounded-lg"
              >
                <SlidersHorizontal className="mr-2 h-4 w-4" />
                Bộ lọc
                {activeFilterCount > 0 && (
                  <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                startIcon={<RefreshCcw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />}
                disabled={isFetching}
              >
                Làm mới
              </Button>
            </div>
          </div>

          {showFilters && (
            <div className="mt-2 space-y-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 shadow-inner">
              <div className="grid gap-4 md:grid-cols-3">
                <PickerDropdown
                  label="Gia sư"
                  options={tutorDropdownOptions}
                  value={tutorId}
                  onChange={(next) => {
                    if (typeof next === "string") {
                      setTutorId(next)
                      setPage(0)
                    }
                  }}
                  placeholder="Tất cả gia sư"
                />
                <PickerDropdown
                  label="Học viên"
                  options={studentDropdownOptions}
                  value={studentId}
                  onChange={(next) => {
                    if (typeof next === "string") {
                      setStudentId(next)
                      setPage(0)
                    }
                  }}
                  placeholder="Tất cả học viên"
                />
                <PickerDropdown
                  label="Sắp xếp"
                  options={sortDropdownOptions}
                  value={sort}
                  onChange={(next) => {
                    if (typeof next === "string") {
                      setSort(next)
                      setPage(0)
                    }
                  }}
                  searchable={false}
                />
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={5}
                    step="0.1"
                    value={minStar}
                    onChange={(event) => {
                      setMinStar(event.target.value)
                      setPage(0)
                    }}
                    className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Sao từ"
                  />
                  <input
                    type="number"
                    min={0}
                    max={5}
                    step="0.1"
                    value={maxStar}
                    onChange={(event) => {
                      setMaxStar(event.target.value)
                      setPage(0)
                    }}
                    className="h-11 w-full rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Sao đến"
                  />
                </div>
                <div className="md:col-span-2">
                  <BaseDateRangePicker
                    value={createdRange}
                    onChange={(range) => {
                      setCreatedRange(range)
                      setPage(0)
                    }}
                    allowClear
                    size="middle"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <tr className="bg-slate-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Thời gian</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Học viên</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Đánh giá</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Nội dung</th>
                </tr>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="px-6 py-10 text-center text-slate-600">
                      <div className="flex items-center justify-center gap-3">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        Đang tải feedback...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell colSpan={4} className="px-6 py-10 text-center text-red-600">
                      <div className="space-y-3">
                        <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu."}</p>
                        <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                          Thử lại
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : feedbacks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="px-6 py-10 text-center text-slate-500">
                      Không tìm thấy feedback nào.
                    </TableCell>
                  </TableRow>
                ) : (
                  feedbacks.map((item) => (
                    <TableRow key={item.id} className="border-b border-slate-50 last:border-0">
                      <TableCell className="px-4 py-3 text-sm text-slate-700">{formatDateTime(item.createdDate)}</TableCell>
                      <TableCell className="px-4 py-3 text-sm text-slate-700">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900">{item.studentUsername || "Ẩn danh"}</p>
                          <p className="text-xs text-slate-500">Student ID: {item.studentAccId ?? "—"}</p>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-slate-700">
                        <RatingPill star={Number(item.star || 0)} />
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-slate-700">
                        {item.content || <span className="text-slate-400">—</span>}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 pt-4 md:flex-row">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span>Kích thước trang:</span>
            <div className="w-40">
              <PickerDropdown
                label="Số dòng"
                options={[10, 20, 50].map((option) => ({ value: String(option), label: `${option}/trang` }))}
                value={String(size)}
                onChange={(next) => {
                  if (typeof next === "string") {
                    setSize(Number(next))
                    setPage(0)
                  }
                }}
                searchable={false}
              />
            </div>
          </div>
            <Pagination currentPage={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(Math.max(0, p - 1))} />
          </div>
        </ComponentCard>
      </div>
    </div>
  )
}

export default FeedbackTable
