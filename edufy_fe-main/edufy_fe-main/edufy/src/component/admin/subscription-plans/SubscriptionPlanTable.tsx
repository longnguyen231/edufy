"use client"

import { useMemo, useState } from "react"
import { Loader2, Plus, RefreshCcw, Trash2, Undo2, Eye, Pencil } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import {
  useAdminSubscriptionPlanList,
  useDeleteSubscriptionPlan,
  useRestoreSubscriptionPlan,
} from "@/src/hook/admin/useSubscriptionPlans"
import useConfirm from "@/src/hook/useConfirm"
import type { AdminSubscriptionPlanSearchParams, AdminSubscriptionPlan } from "@/src/type/admin/subscription-plan"

const SORT_OPTIONS = [
  { label: "Mới cập nhật", value: "lastModifiedDate,desc" },
  { label: "Ngày tạo (mới nhất)", value: "createdDate,desc" },
  { label: "Ngày tạo (cũ nhất)", value: "createdDate,asc" },
  { label: "Mã gói A-Z", value: "code,asc" },
  { label: "Tên gói A-Z", value: "name,asc" },
  { label: "Đặt cọc cao → thấp", value: "depositAmount,desc" },
  { label: "Boost cao → thấp", value: "searchBoostWeight,desc" },
]

const formatCurrency = (value?: number | null) => {
  if (typeof value !== "number") return "—"
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value)
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

interface SubscriptionPlanTableProps {
  onCreate: () => void
  onEdit: (id: string) => void
  onView: (id: string) => void
}

const SubscriptionPlanTable = ({ onCreate, onEdit, onView }: SubscriptionPlanTableProps) => {
  const queryClient = useQueryClient()
  const [keyword, setKeyword] = useState("")
  const [includeDeleted, setIncludeDeleted] = useState(false)
  const [sort, setSort] = useState(SORT_OPTIONS[0].value)
  const [durationFrom, setDurationFrom] = useState("")
  const [durationTo, setDurationTo] = useState("")
  const [boostFrom, setBoostFrom] = useState("")
  const [boostTo, setBoostTo] = useState("")
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)

  const params: AdminSubscriptionPlanSearchParams = useMemo(
    () => ({
      keyword: keyword.trim() || undefined,
      includeDeleted,
      sort,
      durationFrom: durationFrom ? Number(durationFrom) : undefined,
      durationTo: durationTo ? Number(durationTo) : undefined,
      searchBoostWeightFrom: boostFrom ? Number(boostFrom) : undefined,
      searchBoostWeightTo: boostTo ? Number(boostTo) : undefined,
      page,
      size,
    }),
    [boostFrom, boostTo, durationFrom, durationTo, includeDeleted, keyword, page, size, sort],
  )

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminSubscriptionPlanList(params)
  const deleteMutation = useDeleteSubscriptionPlan()
  const restoreMutation = useRestoreSubscriptionPlan()
  const confirm = useConfirm()
  const router = useRouter()

  const SORT_PICKER: PickerOption[] = SORT_OPTIONS.map((option) => ({ value: option.value, label: option.label }))

  const handleDelete = async (plan: AdminSubscriptionPlan) => {
    const { confirmed, reason } = await confirm({
      type: "delete",
      title: "Đưa vào Recycle Bin",
      message: <p className="text-sm text-slate-700">Gói sẽ được di chuyển vào Recycle Bin (không xoá vĩnh viễn).</p>,
      confirmText: "Đưa vào Recycle Bin",
      cancelText: "Hủy",
      requireReason: true,
      reasonLabel: "Lý do xoá",
      reasonPlaceholder: "Nhập lý do để tiếp tục",
    })
    if (!confirmed) return
    await deleteMutation.mutateAsync({ id: plan.id, payload: { reason: reason || undefined, module: "admin/subscription-plans", force: false } })
    toast.success("Đã đưa vào Recycle Bin", {
      action: { label: "Mở Recycle Bin", onClick: () => router.push("/admin/recycle-bin?entityType=SUBSCRIPTION_PLAN") },
    })
  }

  const handleRestore = async (planId: string) => {
    try {
      await restoreMutation.mutateAsync(planId)
    } catch {
      /* handled */
    }
  }

  const resetFilters = () => {
    setKeyword("")
    setIncludeDeleted(false)
    setSort(SORT_OPTIONS[0].value)
    setDurationFrom("")
    setDurationTo("")
    setBoostFrom("")
    setBoostTo("")
    setPage(0)
    setSize(10)
    void refetch()
  }

  const handleRefresh = () => {
    setPage(0)
    void queryClient.invalidateQueries({ queryKey: ["admin-subscription-plans"] }).then(() => refetch())
  }

  const plans = data?.content ?? []
  const totalPages = Math.max(1, data?.totalPages ?? 1)

  return (
    <ComponentCard title="Gói đăng ký gia sư" desc="Tạo, cập nhật và theo dõi các gói subscription.">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <input
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value)
              setPage(0)
            }}
            className="h-11 w-full max-w-xs rounded-lg border border-gray-200 px-4 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Tìm mã hoặc tên gói"
          />
          <PickerDropdown
            label="Sắp xếp"
            value={sort}
            onChange={(value) => {
              if (typeof value === "string") {
                setSort(value)
                setPage(0)
              }
            }}
            options={SORT_PICKER}
            placeholder="Chọn thứ tự"
          />
          <input
            type="number"
            value={durationFrom}
            onChange={(event) => {
              setDurationFrom(event.target.value)
              setPage(0)
            }}
            className="h-11 w-28 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Tháng từ"
            min={0}
          />
          <input
            type="number"
            value={durationTo}
            onChange={(event) => {
              setDurationTo(event.target.value)
              setPage(0)
            }}
            className="h-11 w-28 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Tháng đến"
            min={0}
          />
          <input
            type="number"
            value={boostFrom}
            onChange={(event) => {
              setBoostFrom(event.target.value)
              setPage(0)
            }}
            className="h-11 w-32 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Boost từ"
            min={0}
          />
          <input
            type="number"
            value={boostTo}
            onChange={(event) => {
              setBoostTo(event.target.value)
              setPage(0)
            }}
            className="h-11 w-32 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="Boost đến"
            min={0}
          />
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(event) => {
                setIncludeDeleted(event.target.checked)
                setPage(0)
              }}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary/40"
            />
            Hiển thị đã xóa
          </label>

          {(keyword || includeDeleted || durationFrom || durationTo || boostFrom || boostTo || sort !== SORT_OPTIONS[0].value) && (
            <button type="button" onClick={resetFilters} className="text-sm font-medium text-primary">
              Đặt lại lọc
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleRefresh} startIcon={<RefreshCcw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />} disabled={isFetching}>
            Làm mới
          </Button>
          <Button onClick={onCreate} startIcon={<Plus className="h-4 w-4" />}>
            Tạo gói mới
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <tr className="bg-slate-50">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Mã</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Tên gói</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Thời hạn</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Buổi/tuần</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Đặt cọc</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Boost</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Hoàn tiền</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Trạng thái</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">Cập nhật</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">Thao tác</th>
            </tr>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="px-6 py-10 text-center text-slate-600">
                  <div className="flex items-center justify-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    Đang tải danh sách gói...
                  </div>
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={10} className="px-6 py-10 text-center text-red-600">
                  <div className="space-y-3">
                    <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu."}</p>
                    <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                      Thử lại
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : plans.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="px-6 py-10 text-center text-slate-500">
                  Chưa có gói đăng ký nào.
                </TableCell>
              </TableRow>
            ) : (
              plans.map((plan) => (
                <TableRow key={plan.id} className="border-b border-slate-50 last:border-0">
                  <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">{plan.code}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-800">{plan.name}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{plan.durationMonths} tháng</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{plan.weeklyMaxSessions}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{formatCurrency(plan.depositAmount)}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">x{plan.searchBoostWeight}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">
                    {plan.refundAmountType
                      ? `${plan.refundAmountType === "PERCENT" ? "%" : "VND"}: ${plan.refundAmountValue}`
                      : "Không"}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Badge variant="light" color={plan.isDeleted ? "warning" : "success"}>
                      {plan.isDeleted ? "Đã ẩn" : "Đang hoạt động"}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-600">{formatDateTime(plan.lastModifiedDate)}</TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => onView(plan.id)} startIcon={<Eye className="h-4 w-4" />}>
                        Xem
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onEdit(plan.id)} startIcon={<Pencil className="h-4 w-4" />}>
                        Sửa
                      </Button>
                      {plan.isDeleted ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRestore(plan.id)}
                          disabled={restoreMutation.isPending}
                          startIcon={<Undo2 className="h-4 w-4" />}
                        >
                          Khôi phục
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600"
                          onClick={() => handleDelete(plan)}
                          disabled={deleteMutation.isPending}
                          startIcon={<Trash2 className="h-4 w-4" />}
                        >
                          Xóa
                        </Button>
                      )}
                    </div>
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
          <select
            value={size}
            onChange={(event) => {
              setSize(Number(event.target.value))
              setPage(0)
            }}
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {[10, 20, 50].map((option) => (
              <option key={option} value={option}>
                {option}/trang
              </option>
            ))}
          </select>
        </div>
        <Pagination currentPage={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(Math.max(0, p - 1))} />
      </div>
    </ComponentCard>
  )
}

export default SubscriptionPlanTable
