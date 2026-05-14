"use client"

import { useMemo, useState } from "react"
import { type Dayjs } from "dayjs"
import { Loader2, RefreshCcw, RotateCcw, Search, SlidersHorizontal, SortAsc, SortDesc } from "lucide-react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import dynamic from "next/dynamic"

import { Table, TableBody, TableCell, TableHeader, TableRow } from "../ui/table"
import Badge from "../ui/badge/Badge"
import Button from "../ui/button/Button"
const ViewApplicantModal = dynamic(() => import("../modal/ViewApplicantModal"), { ssr: false })

import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import BaseDatePicker from "@/src/component/common/BaseDatePicker"
import useConfirm from "@/src/hook/useConfirm"
import { tutorApplicationApi } from "@/src/service/tutor-contact-signing/tutor-application"
import type { TutorApplicationListItem } from "@/src/type/tutor-appilcation"

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED"
type SortOption = "submitted-desc" | "submitted-asc" | "name-asc" | "name-desc"

const PAGE_SIZE = 10

const statusConfig = {
  PENDING: { color: "warning", label: "Chờ duyệt" },
  APPROVED: { color: "success", label: "Đã duyệt" },
  REJECTED: { color: "error", label: "Từ chối" },
} as const

const buttonColorConfig: Record<
  "APPROVED" | "PENDING" | "REJECTED",
  { view: string; approve: string; reject: string }
> = {
  APPROVED: {
    view: "bg-green-500 hover:bg-green-600 text-white",
    approve: "bg-green-500 opacity-50 cursor-not-allowed",
    reject: "bg-gray-300 text-gray-600 cursor-not-allowed",
  },
  PENDING: {
    view: "bg-yellow-500 hover:bg-yellow-600 text-white",
    approve: "bg-green-500 hover:bg-green-600 text-white",
    reject: "bg-red-500 hover:bg-red-600 text-white",
  },
  REJECTED: {
    view: "bg-red-500 hover:bg-red-600 text-white",
    approve: "bg-gray-300 text-gray-600 cursor-not-allowed",
    reject: "bg-red-500 opacity-50 cursor-not-allowed",
  },
}

const defaultFilters = {
  keyword: "",
  status: "ALL" as StatusFilter,
  submittedFrom: null as Dayjs | null,
  submittedTo: null as Dayjs | null,
  sort: "submitted-desc" as SortOption,
  page: 1,
}

const formatDateTime = (value?: string | null, pattern = "dd/MM/yyyy HH:mm") => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (n: number) => n.toString().padStart(2, "0")
  const replacements: Record<string, string> = {
    dd: pad(date.getDate()),
    MM: pad(date.getMonth() + 1),
    yyyy: `${date.getFullYear()}`,
    HH: pad(date.getHours()),
    mm: pad(date.getMinutes()),
  }
  return pattern.replace(/dd|MM|yyyy|HH|mm/g, (token) => replacements[token] || token)
}

export default function CVList() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState(defaultFilters)
  const [showFilters, setShowFilters] = useState(false)
  const [selectedApplicant, setSelectedApplicant] = useState<TutorApplicationListItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const statusOptions: PickerOption[] = useMemo(
    () => [
      { value: "ALL", label: "Tất cả trạng thái" },
      { value: "PENDING", label: "Chờ duyệt" },
      { value: "APPROVED", label: "Đã duyệt" },
      { value: "REJECTED", label: "Từ chối" },
    ],
    [],
  )
  const sortOptions: PickerOption[] = useMemo(
    () => [
      { value: "submitted-desc", label: "Mới nộp trước" },
      { value: "submitted-asc", label: "Cũ nhất" },
      { value: "name-asc", label: "Tên A-Z" },
      { value: "name-desc", label: "Tên Z-A" },
    ],
    [],
  )

  const { data: applications = [], isLoading, isFetching, isError, refetch, error } = useQuery({
    queryKey: ["tutor-applications"],
    queryFn: tutorApplicationApi.getAllApplications,
    staleTime: 30_000,
  })

  const activeFilterCount =
    (filters.status !== "ALL" ? 1 : 0) +
    (filters.submittedFrom ? 1 : 0) +
    (filters.submittedTo ? 1 : 0) +
    (filters.sort !== "submitted-desc" ? 1 : 0)

  const approveMutation = useMutation({
    mutationFn: (id: string) => tutorApplicationApi.approveApplication(id),
    onSuccess: async () => {
      toast.success("Duyệt hồ sơ thành công")
      await queryClient.invalidateQueries({ queryKey: ["tutor-applications"] })
    },
    onError: () => toast.error("Lỗi khi duyệt hồ sơ"),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => tutorApplicationApi.rejectApplication(id, reason),
    onSuccess: async () => {
      toast.success("Từ chối hồ sơ thành công")
      await queryClient.invalidateQueries({ queryKey: ["tutor-applications"] })
    },
    onError: () => toast.error("Lỗi khi từ chối hồ sơ"),
  })
  const confirm = useConfirm()

  const handleApprove = (id: string) => {
    approveMutation.mutate(id)
  }

  const handleReject = async (id: string) => {
    const { confirmed, reason } = await confirm({
      type: "warning",
      title: "Từ chối hồ sơ",
      message: "Nhập lý do từ chối để tiếp tục.",
      confirmText: "Từ chối",
      cancelText: "Hủy",
      requireReason: true,
      reasonLabel: "Lý do từ chối",
      reasonPlaceholder: "Nhập lý do từ chối",
    })
    const trimmedReason = reason?.trim()
    if (!confirmed || !trimmedReason) {
      toast.warning("Vui lòng nhập lý do từ chối")
      return
    }
    rejectMutation.mutate({ id, reason: trimmedReason })
  }

  const handleView = (app: TutorApplicationListItem) => {
    setSelectedApplicant(app)
    setIsModalOpen(true)
  }

  const handleFilterChange = (partial: Partial<typeof filters>) => {
    setFilters((prev) => ({
      ...prev,
      ...partial,
      page: partial.page ?? 1,
    }))
  }

  const handleResetFilters = () => {
    setFilters(defaultFilters)
    setShowFilters(false)
  }

  const handleRefresh = async () => {
    await refetch()
    toast.success("Đã làm mới danh sách hồ sơ")
  }

  const filtered = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase()
    const from = filters.submittedFrom ? filters.submittedFrom.startOf("day").valueOf() : null
    const to = filters.submittedTo ? filters.submittedTo.endOf("day").valueOf() : null

    const list = applications.filter((app) => {
      if (filters.status !== "ALL" && app.status !== filters.status) return false
      if (keyword) {
        const haystack = `${app.firstName} ${app.lastName} ${app.email} ${app.phone} ${app.address}`.toLowerCase()
        if (!haystack.includes(keyword)) return false
      }
      const submittedAt = new Date(app.submittedAt).getTime()
      if (from && submittedAt < from) return false
      if (to && submittedAt > to) return false
      return true
    })

    const sorted = [...list].sort((a, b) => {
      switch (filters.sort) {
        case "submitted-asc":
          return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
        case "name-asc":
          return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`)
        case "name-desc":
          return `${b.lastName} ${b.firstName}`.localeCompare(`${a.lastName} ${a.firstName}`)
        case "submitted-desc":
        default:
          return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      }
    })

    const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
    const currentPage = Math.min(filters.page, totalPages)
    const start = (currentPage - 1) * PAGE_SIZE
    const pageItems = sorted.slice(start, start + PAGE_SIZE)

    return { pageItems, totalPages, totalItems: sorted.length, currentPage }
  }, [applications, filters])

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative h-11 w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={filters.keyword}
              onChange={(event) => handleFilterChange({ keyword: event.target.value, page: 1 })}
              placeholder="Tìm họ tên, email, điện thoại..."
              className="h-11 w-full rounded-lg border border-gray-200 px-4 pl-10 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {(filters.keyword || activeFilterCount > 0) && (
            <Button
              variant="outline"
              size="sm"
              className="self-start rounded-full border-slate-200 bg-white px-4 text-slate-700 hover:border-primary/40 hover:text-primary"
              onClick={handleResetFilters}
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
        <div className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 shadow-inner">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-3 rounded-xl border border-white/60 bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-700">Trạng thái</p>
              <PickerDropdown
                label="Chọn trạng thái"
                options={statusOptions}
                value={filters.status}
                onChange={(next) => {
                  if (typeof next === "string") {
                    handleFilterChange({ status: next as StatusFilter, page: 1 })
                  }
                }}
                placeholder="Tất cả trạng thái"
              />
            </div>
            <div className="space-y-3 rounded-xl border border-white/60 bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-700">Ngày nộp</p>
              <div className="grid grid-cols-2 gap-3">
                <BaseDatePicker
                  value={filters.submittedFrom}
                  onChange={(value) => handleFilterChange({ submittedFrom: value, page: 1 })}
                  placeholder="Từ ngày nộp"
                  allowClear
                  size="middle"
                  className="h-11 w-full"
                />
                <BaseDatePicker
                  value={filters.submittedTo}
                  onChange={(value) => handleFilterChange({ submittedTo: value, page: 1 })}
                  placeholder="Đến ngày nộp"
                  allowClear
                  size="middle"
                  className="h-11 w-full"
                />
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-white/60 bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-700">Sắp xếp</p>
              <PickerDropdown
                label="Chọn sắp xếp"
                options={sortOptions}
                value={filters.sort}
                onChange={(next) => {
                  if (typeof next === "string") {
                    handleFilterChange({ sort: next as SortOption, page: 1 })
                  }
                }}
                searchable={false}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 font-semibold text-slate-800 shadow">
          {filtered.totalItems} hồ sơ
        </span>
        <span className="flex items-center gap-2 text-slate-500">
          {filters.sort.includes("submitted") ? <SortDesc className="h-4 w-4" /> : <SortAsc className="h-4 w-4" />}
          Sắp xếp: {
            {
              "submitted-desc": "Ngày nộp ↓",
              "submitted-asc": "Ngày nộp ↑",
              "name-asc": "Tên A-Z",
              "name-desc": "Tên Z-A",
            }[filters.sort]
          }
        </span>
      </div>

      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1100px]">
          <Table>
            <TableHeader className="border-b border-gray-100">
              <TableRow>
                <TableCell isHeader className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Họ tên</TableCell>
                <TableCell isHeader className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Email</TableCell>
                <TableCell isHeader className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Số điện thoại</TableCell>
                <TableCell isHeader className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Trạng thái</TableCell>
                <TableCell isHeader className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Ngày nộp</TableCell>
                <TableCell isHeader className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Hành động</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100">
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-slate-600">
                    <div className="flex items-center justify-center gap-3">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      Đang tải dữ liệu...
                    </div>
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-red-600">
                    <div className="space-y-2">
                      <p>{error instanceof Error ? error.message : "Không thể tải danh sách hồ sơ."}</p>
                      <Button variant="outline" onClick={() => refetch()}>Thử lại</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filtered.pageItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Không có hồ sơ nào phù hợp bộ lọc.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.pageItems.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell className="px-5 py-4 text-sm font-semibold text-slate-900">
                      <p>{app.lastName} {app.firstName}</p>
                      <p className="text-xs text-slate-500">{app.address}</p>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-slate-700">{app.email}</TableCell>
                    <TableCell className="px-4 py-3 text-sm text-slate-700">{app.phone}</TableCell>
                    <TableCell className="px-4 py-3">
                      {(() => {
                        const statusKey = app.status as keyof typeof statusConfig
                        const statusMeta = statusConfig[statusKey]
                        return (
                          <Badge size="sm" color={statusMeta?.color ?? "secondary"}>
                            {statusMeta?.label ?? app.status}
                          </Badge>
                        )
                      })()}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-slate-700">
                      {formatDateTime(app.submittedAt, "dd/MM/yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        {(() => {
                          const statusKey = app.status as keyof typeof buttonColorConfig
                          const colors = buttonColorConfig[statusKey]
                          return (
                            <>
                              <Button
                                size="sm"
                                className={colors.view}
                                onClick={() => handleView(app)}
                              >
                                Xem
                              </Button>
                              <Button
                                size="sm"
                                className={colors.approve}
                                onClick={() => handleApprove(app.id)}
                                disabled={app.status !== "PENDING" || approveMutation.isPending}
                              >
                                Duyệt
                              </Button>
                              <Button
                                size="sm"
                                className={colors.reject}
                                onClick={() => handleReject(app.id)}
                                disabled={app.status !== "PENDING" || rejectMutation.isPending}
                              >
                                Từ chối
                              </Button>
                            </>
                          )
                        })()}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <span>
          Trang {filtered.currentPage} / {filtered.totalPages}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleFilterChange({ page: Math.max(1, filtered.currentPage - 1) })}
            disabled={filtered.currentPage === 1}
          >
            Trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleFilterChange({ page: Math.min(filtered.totalPages, filtered.currentPage + 1) })}
            disabled={filtered.currentPage >= filtered.totalPages}
          >
            Tiếp
          </Button>
        </div>
      </div>

      <ViewApplicantModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} applicant={selectedApplicant} />
    </div>
  )
}
