"use client"

import { type ComponentProps, useEffect, useMemo, useState } from "react"
import { type Dayjs } from "dayjs"
import { Clock3, Loader2, RefreshCcw, RotateCcw, SlidersHorizontal, Trash2, Search } from "lucide-react"

import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import type { RecycleBinPage, RecycleBinRecord } from "@/src/service/admin/recycle-bin"
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import BaseDatePicker from "@/src/component/common/BaseDatePicker"

type Props = {
  data?: RecycleBinPage | null
  loading?: boolean
  keyword?: string
  onKeywordChange?: (value: string) => void
  entityType?: string
  onEntityTypeChange?: (value: string) => void
  deletedFrom?: Dayjs | null
  deletedTo?: Dayjs | null
  onDeletedFromChange?: (value: Dayjs | null) => void
  onDeletedToChange?: (value: Dayjs | null) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  onRestore: (record: RecycleBinRecord) => void
  onPurge: (record: RecycleBinRecord) => void
  onBulkRestore: (records: RecycleBinRecord[]) => void
  onBulkPurge: (records: RecycleBinRecord[]) => void
  total?: number
  onRefresh?: () => void
}

const pageSizeOptions = [10, 20, 50]
const entityOptions: PickerOption[] = [
  { value: "all", label: "Tất cả" },
  { value: "GRADE", label: "Khối lớp" },
  { value: "SUBJECT", label: "Môn học" },
  { value: "NEWS", label: "Tin tức" },
  { value: "SUBSCRIPTION_PLAN", label: "Gói đăng ký" },
]

const RecycleBinTable = ({
  data,
  loading,
  total,
  keyword = "",
  entityType = "all",
  deletedFrom = null,
  deletedTo = null,
  onKeywordChange,
  onEntityTypeChange,
  onDeletedFromChange,
  onDeletedToChange,
  onPageChange,
  onPageSizeChange,
  onRestore,
  onPurge,
  onBulkRestore,
  onBulkPurge,
  onRefresh,
}: Props) => {
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [showFilters, setShowFilters] = useState(false)
  const records = useMemo(() => data?.content ?? [], [data?.content])
  const totalPages = data?.totalPages ?? 0
  const totalRecords = total ?? data?.totalElements ?? records.length

  const selectedRows = useMemo(() => records.filter((r) => selected[r.id]), [records, selected])
  const allSelected = records.length > 0 && records.every((r) => selected[r.id])
  const selectedCount = selectedRows.length
  const activeFilterCount =
    (entityType && entityType !== "all" ? 1 : 0) +
    (deletedFrom ? 1 : 0) +
    (deletedTo ? 1 : 0) +
    (keyword ? 1 : 0)

  useEffect(() => {
    setSelected({})
  }, [records])

  const toggleSelect = (id: string) => {
    setSelected((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelected({})
    } else {
      const next: Record<string, boolean> = {}
      records.forEach((r) => {
        next[r.id] = true
      })
      setSelected(next)
    }
  }

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })

  const entityBadgeColor = (type: string): ComponentProps<typeof Badge>["color"] => {
    if (type.includes("SUBJECT")) return "primary"
    if (type.includes("GRADE")) return "info"
    if (type.includes("NEWS")) return "warning"
    if (type.includes("SUBSCRIPTION")) return "success"
    return "dark"
  }

  const parseSnapshot = (snapshot?: string | null): Record<string, any> | null => {
    if (!snapshot) return null
    try {
      return JSON.parse(snapshot)
    } catch (_err) {
      return null
    }
  }

  const displayName = (record: RecycleBinRecord) => {
    if (record.displayName) return record.displayName
    const parsed = parseSnapshot(record.snapshot)
    const nameCandidate =
      parsed?.name ||
      parsed?.title ||
      parsed?.fullName ||
      parsed?.username ||
      parsed?.email ||
      parsed?.id ||
      record.entityId
    return String(nameCandidate)
  }

  const displayReason = (record: RecycleBinRecord) => record.reason || parseSnapshot(record.snapshot)?.reason || "Không có lý do"

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative h-11 w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={keyword ?? ""}
              onChange={(e) => onKeywordChange?.(e.target.value)}
              placeholder="Tìm tên bản ghi hoặc ID"
              className="h-11 w-full rounded-lg border border-slate-200 px-4 pl-10 text-sm text-slate-700 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200 dark:border-white/10 dark:bg-white/[0.02] dark:text-white"
            />
          </div>
          {(activeFilterCount > 0 || (keyword ?? "")) && (
            <Button
              variant="outline"
              size="sm"
              className="self-start rounded-full border-slate-200 bg-white px-4 text-slate-700 hover:border-orange-300 hover:text-orange-600"
              onClick={() => {
                onKeywordChange?.("")
                onEntityTypeChange?.("all")
                onDeletedFromChange?.(null)
                onDeletedToChange?.(null)
                setShowFilters(false)
              }}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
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
              <span className="ml-2 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-600">
                {activeFilterCount}
              </span>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            startIcon={
              loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />
            }
            disabled={loading}
            onClick={onRefresh}
          >
            Làm mới
          </Button>
          <Button
            size="sm"
            variant="outline"
            startIcon={loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            disabled={selectedCount === 0 || loading}
            onClick={() => onBulkRestore(selectedRows)}
          >
            Khôi phục đã chọn
          </Button>
          <Button
            size="sm"
            variant="destructive"
            startIcon={loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            disabled={selectedCount === 0 || loading}
            onClick={() => onBulkPurge(selectedRows)}
          >
            Xoá hẳn đã chọn
          </Button>
        </div>
      </div>

      {showFilters && (
        <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-inner dark:border-white/10 dark:bg-white/[0.02]">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-slate-700 dark:text-white">Loại bản ghi</p>
              <PickerDropdown
                label="Chọn loại"
                value={entityType ?? "all"}
                onChange={(value) => onEntityTypeChange?.(value as string)}
                options={entityOptions}
                placeholder="Tất cả"
              />
            </div>
            <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-slate-700 dark:text-white">Ngày xoá</p>
              <div className="grid grid-cols-2 gap-3">
                <BaseDatePicker
                  value={deletedFrom ?? null}
                  onChange={(value) => onDeletedFromChange?.(value)}
                  allowClear
                  size="middle"
                  className="h-10 w-full"
                />
                <BaseDatePicker
                  value={deletedTo ?? null}
                  onChange={(value) => onDeletedToChange?.(value)}
                  allowClear
                  size="middle"
                  className="h-10 w-full"
                />
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-slate-700 dark:text-white">Tổng số</p>
              <p className="text-xl font-semibold text-slate-900 dark:text-white">{totalRecords}</p>
              <p className="text-xs text-slate-500">Bao gồm các bản ghi chưa bị xoá hẳn</p>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-3xl border border-slate-100 bg-white shadow-sm">
        <Table className="min-w-[960px] divide-y divide-slate-100 text-sm">
          <TableHeader className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <TableRow>
              <TableCell isHeader className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-400"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  aria-label="Chọn tất cả"
                />
              </TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Bản ghi</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Loại bảng</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Người xoá</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Thời gian</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Lý do</TableCell>
              <TableCell isHeader className="px-4 py-3 text-right">Thao tác</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-slate-100">
            {loading && records.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`} className="bg-white">
                  <TableCell colSpan={7} className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-slate-100" />
                      <div className="flex w-full flex-col gap-2">
                        <div className="h-3 w-1/3 rounded bg-slate-100" />
                        <div className="h-3 w-2/3 rounded bg-slate-100" />
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              records.map((r) => (
                <TableRow key={r.id} className="hover:bg-slate-50/60">
                  <TableCell className="px-4 py-3">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 text-orange-500 focus:ring-orange-400"
                      checked={Boolean(selected[r.id])}
                      onChange={() => toggleSelect(r.id)}
                      aria-label={`Chọn ${r.entityType} ${r.entityId}`}
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Badge size="sm" variant="light" color={entityBadgeColor(r.entityType)}>
                          {r.entityType}
                        </Badge>
                        <span className="text-xs font-medium text-slate-600" title={displayName(r)}>
                          {displayName(r)}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {r.module ?? "Không rõ module"}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium text-slate-800">{r.deletedBy}</span>
                      <span className="text-xs text-slate-500">Restore state: {r.restoreState ?? "N/A"}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-slate-700">
                      <Clock3 className="h-4 w-4 text-slate-400" />
                      <span>{formatDate(r.deletedAt)}</span>
                    </div>
                    {r.purgedAt && <p className="text-xs text-red-500">Đã xoá hẳn lúc {formatDate(r.purgedAt)}</p>}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <p className="font-semibold text-slate-800">{displayReason(r)}</p>
                    {/* <p className="mt-1 line-clamp-3 text-xs text-slate-500" title={r.snapshot ?? ""}>
                      {r.snapshot ?? "Không có snapshot"}
                    </p> */}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        startIcon={<RotateCcw className="h-4 w-4" />}
                        disabled={loading}
                        onClick={() => onRestore(r)}
                      >
                        Khôi phục
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        startIcon={<Trash2 className="h-4 w-4" />}
                        disabled={loading}
                        onClick={() => onPurge(r)}
                      >
                        Xoá hẳn
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
            {records.length === 0 && !loading && (
              <TableRow>
                <TableCell colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                  Không có bản ghi đã xoá.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span className="font-semibold text-slate-800">Kích thước trang</span>
          <select
            className="h-10 rounded-lg border border-slate-200 px-3 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            value={data?.size ?? 20}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
        <Pagination
          currentPage={(data?.page ?? 0) + 1}
          totalPages={Math.max(1, totalPages)}
          onPageChange={(p) => onPageChange(Math.max(0, p - 1))}
        />
      </div>
    </div>
  )
}

export default RecycleBinTable
