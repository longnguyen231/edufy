"use client"

import { useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { RefreshCw } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"
import adminSupportService from "@/src/service/admin/support"
import type {
  AdminSupportList,
  AdminSupportRequest,
  AdminSupportSearchParams,
  SupportEntityType,
  SupportStatus,
} from "@/src/type/admin/support"
import { cn } from "@/src/lib/utils"
import { toast } from "sonner"

type FormFilterState = {
  keyword: string
  entityType: "" | SupportEntityType
  status: "" | SupportStatus
  createdFrom: string
  createdTo: string
}

const FORM_DEFAULTS: FormFilterState = {
  keyword: "",
  entityType: "",
  status: "",
  createdFrom: "",
  createdTo: "",
}

const ENTITY_LABELS: Record<SupportEntityType, string> = {
  STUDENT: "Học viên",
  TUTOR: "Gia sư",
  GUEST: "Khách vãng lai",
}

const STATUS_LABELS: Record<SupportStatus, { label: string; className: string }> = {
  NEW: { label: "Mới", className: "bg-amber-100 text-amber-800" },
  DONE: { label: "Đã xử lý", className: "bg-emerald-100 text-emerald-700" },
  CANCEL: { label: "Đã hủy", className: "bg-gray-200 text-gray-600" },
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return "—"
  }
  return format(parsed, "dd/MM/yyyy HH:mm")
}

const SupportTable = () => {
  const [formFilters, setFormFilters] = useState<FormFilterState>({ ...FORM_DEFAULTS })
  const [searchParams, setSearchParams] = useState<AdminSupportSearchParams>({ page: 0, size: 10 })
  const queryClient = useQueryClient()

  const query = useQuery<AdminSupportList>({
    queryKey: ["admin-supports", searchParams],
    queryFn: () => adminSupportService.search(searchParams),
    placeholderData: keepPreviousData,
  })

  const supports = query.data?.items ?? []
  const totalPages = query.data?.totalPages ?? 0
  const currentPage = query.data?.page ?? searchParams.page ?? 0
  const [actionTargetId, setActionTargetId] = useState<string | null>(null)

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SupportStatus }) =>
      adminSupportService.updateStatus(id, status),
    onSuccess: (_, variables) => {
      toast.success("Cập nhật trạng thái thành công", {
        description:
          variables.status === "DONE"
            ? "Yêu cầu đã được đánh dấu hoàn tất."
            : "Yêu cầu đã được đánh dấu huỷ.",
      })
      queryClient.invalidateQueries({ queryKey: ["admin-supports"] })
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật trạng thái."
      toast.error("Cập nhật thất bại", { description: message })
    },
    onSettled: () => {
      setActionTargetId(null)
      setPendingAction(null)
    },
  })

  const normalizeDateInput = (value: string) => {
    if (!value) return undefined
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) {
      return undefined
    }
    return date.toISOString()
  }

  const applyFilters = () => {
    setSearchParams((previous) => ({
      ...previous,
      page: 0,
      keyword: formFilters.keyword || undefined,
      entityTypes: formFilters.entityType ? [formFilters.entityType] : undefined,
      statuses: formFilters.status ? [formFilters.status] : undefined,
      createdFrom: normalizeDateInput(formFilters.createdFrom),
      createdTo: normalizeDateInput(formFilters.createdTo),
    }))
  }

  const resetFilters = () => {
    setFormFilters({ ...FORM_DEFAULTS })
    setSearchParams({ page: 0, size: 10 })
  }

  const updatePage = (page: number) => {
    if (page < 0) return
    setSearchParams((previous) => ({
      ...previous,
      page,
    }))
  }

  const [pendingAction, setPendingAction] = useState<{ id: string; status: SupportStatus } | null>(null)

  const handleUpdateStatus = (id: string, status: SupportStatus) => {
    if (!id) return
    setPendingAction({ id, status })
  }

  const confirmUpdate = () => {
    if (!pendingAction) return
    setActionTargetId(pendingAction.id)
    statusMutation.mutate({ id: pendingAction.id, status: pendingAction.status })
  }

  const closeConfirm = () => {
    if (statusMutation.isPending) return
    setPendingAction(null)
  }

  const isProcessingAction = (id: string) => statusMutation.isPending && actionTargetId === id

  const renderStatus = (status?: SupportStatus | null) => {
    if (!status) {
      return <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">Không rõ</span>
    }
    const config = STATUS_LABELS[status]
    return (
      <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", config.className)}>{config.label}</span>
    )
  }

  const renderEntity = (entity?: SupportEntityType | null) => {
    if (!entity) return "—"
    return ENTITY_LABELS[entity] ?? entity
  }

  const renderTableBody = () => {
    if (query.isLoading) {
      return (
        <tr>
          <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
            Đang tải dữ liệu hỗ trợ...
          </td>
        </tr>
      )
    }
    if (query.isError) {
      return (
        <tr>
          <td colSpan={7} className="py-10 text-center text-sm text-destructive">
            {(query.error as Error)?.message || "Không thể tải danh sách hỗ trợ."}
          </td>
        </tr>
      )
    }
    if (supports.length === 0) {
      return (
        <tr>
          <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
            Chưa có yêu cầu hỗ trợ nào phù hợp.
          </td>
        </tr>
      )
    }

    return supports.map((item: AdminSupportRequest) => (
      <tr key={item.id} className="border-b border-slate-100">
        <td className="px-4 py-3 text-sm font-semibold text-slate-900">{item.fullName || "—"}</td>
        <td className="px-4 py-3 text-sm text-slate-600">
          <div className="space-y-1">
            <p>{item.phone || "—"}</p>
            <p className="text-xs text-slate-500">{item.email || "—"}</p>
          </div>
        </td>
        <td className="px-4 py-3 text-sm text-slate-600">{renderEntity(item.entityType)}</td>
        <td className="px-4 py-3">{renderStatus(item.status)}</td>
        <td className="px-4 py-3 text-sm text-slate-600">
          <p className="line-clamp-2 break-words">{item.message || "—"}</p>
        </td>
        <td className="px-4 py-3 text-sm text-slate-500">{formatDateTime(item.createdAt)}</td>
        <td className="px-4 py-3 text-sm">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-emerald-500 text-emerald-600 hover:bg-emerald-50 disabled:opacity-60"
              disabled={
                item.status === "DONE" || item.status === "CANCEL" || isProcessingAction(item.id)
              }
              onClick={() => handleUpdateStatus(item.id, "DONE")}
            >
              Hoàn tất
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-red-500 text-red-600 hover:bg-red-50 disabled:opacity-60"
              disabled={
                item.status === "CANCEL" || item.status === "DONE" || isProcessingAction(item.id)
              }
              onClick={() => handleUpdateStatus(item.id, "CANCEL")}
            >
              Huỷ
            </Button>
          </div>
        </td>
      </tr>
    ))
  }

  const pagination = !query.isError && supports.length > 0 && (
    <div className="flex items-center justify-between px-4 py-3 text-sm text-slate-600">
      <p>
        Trang {currentPage + 1} / {Math.max(totalPages, 1)}
      </p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={currentPage <= 0 || query.isFetching} onClick={() => updatePage(currentPage - 1)}>
          Trước
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages - 1 || query.isFetching}
          onClick={() => updatePage(currentPage + 1)}
        >
          Sau
        </Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold text-slate-700">
            Từ khóa
            <Input
              value={formFilters.keyword}
              placeholder="Tên, email hoặc nội dung"
              className="mt-2"
              onChange={(event) =>
                setFormFilters((prev) => ({
                  ...prev,
                  keyword: event.target.value,
                }))
              }
            />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Đối tượng
            <select
              value={formFilters.entityType}
              onChange={(event) =>
                setFormFilters((prev) => ({
                  ...prev,
                  entityType: event.target.value as FormFilterState["entityType"],
                }))
              }
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none"
            >
              <option value="">Tất cả</option>
              <option value="STUDENT">Học viên</option>
              <option value="TUTOR">Gia sư</option>
              <option value="GUEST">Khách vãng lai</option>
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Trạng thái
            <select
              value={formFilters.status}
              onChange={(event) =>
                setFormFilters((prev) => ({
                  ...prev,
                  status: event.target.value as FormFilterState["status"],
                }))
              }
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none"
            >
              <option value="">Tất cả</option>
              <option value="NEW">Mới</option>
              <option value="DONE">Đã xử lý</option>
              <option value="CANCEL">Đã hủy</option>
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Từ ngày
              <Input
                type="datetime-local"
                value={formFilters.createdFrom}
                className="mt-2"
                onChange={(event) =>
                  setFormFilters((prev) => ({
                    ...prev,
                    createdFrom: event.target.value,
                  }))
                }
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Đến ngày
              <Input
                type="datetime-local"
                value={formFilters.createdTo}
                className="mt-2"
                onChange={(event) =>
                  setFormFilters((prev) => ({
                    ...prev,
                    createdTo: event.target.value,
                  }))
                }
              />
            </label>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" className="cursor-pointer" onClick={applyFilters} disabled={query.isFetching}>
            Áp dụng bộ lọc
          </Button>
          <Button type="button" className="cursor-pointer" variant="outline" onClick={resetFilters} disabled={query.isFetching}>
            Xóa lọc
          </Button>
          <button
            type="button"
            onClick={() => query.refetch()}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-primary"
          >
            <RefreshCw className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`} />
            Làm mới dữ liệu
          </button>
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-left">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Người liên hệ</th>
                <th className="px-4 py-3">Liên lạc</th>
                <th className="px-4 py-3">Đối tượng</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Nội dung</th>
                <th className="px-4 py-3">Thời gian</th>
                <th className="px-4 py-3">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">{renderTableBody()}</tbody>
          </table>
        </div>
        {pagination}
      </div>
      <ConfirmDialog
        isOpen={Boolean(pendingAction)}
        onClose={closeConfirm}
        onConfirm={confirmUpdate}
        isLoading={statusMutation.isPending}
        title="Bạn có chắc chắn?"
        description={
          pendingAction
            ? `Bạn chuẩn bị đánh dấu yêu cầu này là ${
                pendingAction.status === "DONE" ? "Hoàn tất" : "Huỷ"
              }. Hành động không thể hoàn tác.`
            : undefined
        }
        confirmText="Có"
        cancelText="Không"
      />
    </div>
  )
}

export default SupportTable
