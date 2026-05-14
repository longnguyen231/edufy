"use client"

import { useMemo, useState } from "react"
import { type Dayjs } from "dayjs"
import { Download, Loader2, Search, SlidersHorizontal, Eye, Pencil } from "lucide-react"
import { useRouter } from "next/navigation"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import Button from "@/src/component/admin/ui/button/Button"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import BaseDateRangePicker from "@/src/component/common/BaseDateRangePicker"
import StudentStatusDialog from "@/src/component/admin/student/StudentStatusDialog"
import {
  STUDENT_STATUS_BADGE_COLORS,
  STUDENT_STATUS_LABELS,
  STUDENT_STATUS_OPTIONS,
  formatDateTime,
} from "@/src/component/admin/student/student-helpers"
import useDebounce from "@/src/hook/useDebounce"
import { useAdminStudentList, useExportStudents } from "@/src/hook/admin/useStudents"
import type { AdminStudentStatus, AdminStudentSummary } from "@/src/type/admin/student"

type TriState = "ALL" | "YES" | "NO"

type FilterState = {
  statuses: AdminStudentStatus[]
  createdFrom: Dayjs | null
  createdTo: Dayjs | null
  verified: TriState
}

const defaultFilters: FilterState = {
  statuses: [],
  createdFrom: null,
  createdTo: null,
  verified: "ALL",
}

const sortOptions = [
  { value: "createdDate,desc", label: "Mới nhất" },
  { value: "createdDate,asc", label: "Cũ nhất" },
  { value: "lastModifiedDate,desc", label: "Cập nhật gần nhất" },
  { value: "lastModifiedDate,asc", label: "Cập nhật lâu nhất" },
  { value: "firstName,asc", label: "Tên A-Z" },
  { value: "firstName,desc", label: "Tên Z-A" },
  { value: "lastName,asc", label: "Họ A-Z" },
  { value: "lastName,desc", label: "Họ Z-A" },
]

const pageSizeOptions = [10, 20, 50]

const toIsoOrNull = (value: Dayjs | null) => {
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

const buildRangeLabel = (page: number, size: number, total: number, currentCount: number) => {
  if (total === 0) {
    return "Không có dữ liệu"
  }
  const start = page * size + 1
  const end = page * size + currentCount
  return `Hiển thị ${start} - ${end} trên ${total} học viên`
}

const StudentListView = () => {
  const router = useRouter()
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState("createdDate,desc")
  const [searchInput, setSearchInput] = useState("")
  const [filterDraft, setFilterDraft] = useState<FilterState>(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(defaultFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [statusDialogStudent, setStatusDialogStudent] = useState<AdminStudentSummary | null>(null)
  const debouncedSearch = useDebounce(searchInput, 500)

  const queryParams = useMemo(
    () => ({
      page,
      size: pageSize,
      sort,
      search: debouncedSearch.trim() || undefined,
      statuses: appliedFilters.statuses,
      createdFrom: toIsoOrNull(appliedFilters.createdFrom) ?? undefined,
      createdTo: toIsoOrNull(appliedFilters.createdTo) ?? undefined,
      verified: toBooleanFilter(appliedFilters.verified),
    }),
    [appliedFilters, debouncedSearch, page, pageSize, sort],
  )

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminStudentList(queryParams)
  const exportStudentsMutation = useExportStudents()

  const students = data?.content ?? []
  const totalItems = data?.totalElements ?? 0
  const sortPickerOptions: PickerOption[] = useMemo(
    () => sortOptions.map((option) => ({ value: option.value, label: option.label })),
    [],
  )
  const statusPickerOptions: PickerOption[] = useMemo(
    () => STUDENT_STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label })),
    [],
  )
  const verifiedPickerOptions: PickerOption[] = useMemo(
    () => [
      { value: "ALL", label: "Tất cả" },
      { value: "YES", label: "Đã xác minh" },
      { value: "NO", label: "Chưa xác minh" },
    ],
    [],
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

  const activeFilterCount =
    (appliedFilters.statuses.length > 0 ? 1 : 0) +
    (appliedFilters.createdFrom ? 1 : 0) +
    (appliedFilters.createdTo ? 1 : 0) +
    (appliedFilters.verified !== "ALL" ? 1 : 0)

  const handlePageChange = (nextPage: number) => {
    setPage(Math.max(0, nextPage - 1))
  }

  const handleExport = async () => {
    try {
      await exportStudentsMutation.mutateAsync(queryParams)
    } catch {
      // exportFile handles user messaging
    }
  }

  return (
    <>
      <ComponentCard
        title="Danh sách học viên"
        desc="Tìm kiếm và quản lý học viên sử dụng nền tảng Edufy."
      >
        <section className="space-y-6">
          <div className="rounded-3xl border border-slate-100 bg-slate-50/60 p-5 shadow-inner dark:border-white/5 dark:bg-white/[0.02]">
            <div className="grid gap-4 lg:grid-cols-[1.6fr_auto] lg:items-center">
              <div className="flex flex-col gap-3 md:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên, email, số điện thoại..."
                    value={searchInput}
                    onChange={(event) => {
                      setSearchInput(event.target.value)
                      setPage(0)
                    }}
                    className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-9 pr-4 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-80">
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
                {isFetching && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-primary shadow-sm">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Đang tải...
                  </div>
                )}
                <Button
                  variant="outline"
                  onClick={handleExport}
                  disabled={exportStudentsMutation.isPending}
                  className="rounded-2xl border-slate-200 bg-white text-slate-700"
                >
                  {exportStudentsMutation.isPending ? (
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
                  onClick={() => setShowFilters((prev) => !prev)}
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
              <div className="mt-5 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <PickerDropdown
                    label="Trạng thái học viên"
                    options={statusPickerOptions}
                    value={filterDraft.statuses}
                    onChange={(next) => {
                      if (Array.isArray(next)) {
                        setFilterDraft((prev) => ({ ...prev, statuses: next as AdminStudentStatus[] }))
                      }
                    }}
                    multiple
                    placeholder="Chọn trạng thái"
                  />
                  <PickerDropdown
                    label="Tình trạng xác minh"
                    options={verifiedPickerOptions}
                    value={filterDraft.verified}
                    onChange={(next) => {
                      if (typeof next === "string") {
                        setFilterDraft((prev) => ({ ...prev, verified: next as TriState }))
                      }
                    }}
                    searchable={false}
                    placeholder="Tất cả"
                  />
                  <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                    <p className="text-sm font-semibold text-slate-700">Thời gian</p>
                    <BaseDateRangePicker
                      value={[filterDraft.createdFrom, filterDraft.createdTo]}
                      onChange={(range: [Dayjs | null, Dayjs | null]) => {
                        setFilterDraft((prev) => ({ ...prev, createdFrom: range[0], createdTo: range[1] }))
                      }}
                      allowClear
                      className="w-full"
                      size="middle"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-dashed border-slate-200 pt-4 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
                  <p>Sử dụng bộ lọc để nhanh chóng tìm đúng học viên cần hỗ trợ.</p>
                  <div className="flex gap-3">
                    <Button variant="outline" onClick={handleResetFilters} className="rounded-2xl border-slate-200 bg-white text-slate-700">
                      Đặt lại
                    </Button>
                    <Button onClick={handleApplyFilters} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                      Áp dụng lọc
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-100 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.01]">
            <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-4 text-sm text-slate-600 dark:border-white/10 md:flex-row md:items-center md:justify-between">
              <p>{buildRangeLabel(page, pageSize, totalItems, students.length)}</p>
              <p className="text-slate-400">
                Sắp xếp theo:
                {" "}
                <span className="font-medium text-slate-600">
                  {sortOptions.find((option) => option.value === sort)?.label}
                </span>
              </p>
            </div>
            <div className="max-w-full overflow-x-auto">
              <Table className="min-w-[1000px] divide-y divide-slate-100 dark:divide-white/5">
                <TableHeader className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <TableRow>
                    <TableCell isHeader className="px-6 py-3 text-left">Học viên</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Liên hệ</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Trạng thái</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-left">Thời gian</TableCell>
                    <TableCell isHeader className="px-6 py-3 text-right">Thao tác</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="px-6 py-12 text-center text-slate-500">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          Đang tải danh sách học viên...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : isError ? (
                    <TableRow>
                      <TableCell colSpan={6} className="px-6 py-12 text-center text-red-500">
                        <div className="space-y-3">
                          <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu."}</p>
                          <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                            Thử lại
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : students.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="px-6 py-12 text-center text-slate-500">
                        Không tìm thấy học viên phù hợp.
                      </TableCell>
                    </TableRow>
                  ) : (
                    students.map((student) => (
                      <TableRow key={student.id} className="border-b border-slate-50 last:border-0 dark:border-white/5">
                        <TableCell className="px-6 py-4 text-sm text-slate-800">
                          <p className="font-semibold text-slate-900">
                            {(student.lastName ?? "") + " " + (student.firstName ?? "")}
                          </p>
                          <p className="text-xs text-slate-500">ID: {student.id}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-700">
                          <p>{student.email ?? "Chưa cập nhật"}</p>
                          <p className="text-xs text-slate-500">{student.phone ?? "Chưa có số"}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <Badge variant="light" color={STUDENT_STATUS_BADGE_COLORS[student.status]}>
                            {STUDENT_STATUS_LABELS[student.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-700">
                          <p>Ngày tạo: {formatDateTime(student.createdDate)}</p>
                          <p className="text-xs text-slate-500">Cập nhật: {formatDateTime(student.lastModifiedDate)}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-right">
                          <div className="flex flex-col items-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              startIcon={<Eye className="h-4 w-4" />}
                              onClick={() => router.push(`/admin/students/${student.id}`)}
                              className="rounded-xl border-orange-200 text-orange-700 hover:bg-orange-50"
                            >
                              Xem chi tiết
                            </Button>
                            {/* <Button
                              size="sm"
                              className="rounded-xl bg-primary text-white hover:bg-orange-500"
                              startIcon={<Pencil className="h-4 w-4" />}
                              onClick={() => setStatusDialogStudent(student)}
                            >
                              Cập nhật trạng thái
                            </Button> */}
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
            <p>{buildRangeLabel(page, pageSize, totalItems, students.length)}</p>
            {totalItems > 0 && (
              <Pagination currentPage={page + 1} totalPages={Math.max(1, data?.totalPages ?? 1)} onPageChange={handlePageChange} />
            )}
          </div>
        </section>
      </ComponentCard>

      <StudentStatusDialog
        studentId={statusDialogStudent?.id ?? ""}
        currentStatus={statusDialogStudent?.status ?? "PENDING"}
        isOpen={Boolean(statusDialogStudent)}
        onClose={() => setStatusDialogStudent(null)}
      />
    </>
  )
}

export default StudentListView
