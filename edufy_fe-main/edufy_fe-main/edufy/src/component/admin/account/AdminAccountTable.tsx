"use client"

import { useMemo, useState } from "react"
import { Loader2, Plus, RefreshCcw, Search, ShieldCheck, MailCheck, Eye, Pencil } from "lucide-react"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import Button from "@/src/component/admin/ui/button/Button"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import {
  useAdminAccountDetail,
  useAdminAccountList,
  useAdminAccountMetrics,
  useCreateAdminAccount,
  useToggleAdminAccount,
  useUpdateAdminAccount,
  useVerifyAdminEmail,
} from "@/src/hook/admin/useAdminAccounts"
import type { AdminAccount, AdminAccountSearchParams } from "@/src/type/admin/account"
import useDebounce from "@/src/hook/useDebounce"
import AdminAccountForm from "./AdminAccountForm"

const sortOptions = [
  { label: "Mới tạo", value: "createdTimestamp,desc" },
  { label: "Cũ nhất", value: "createdTimestamp,asc" },
  { label: "Email A-Z", value: "email,asc" },
  { label: "Email Z-A", value: "email,desc" },
]

const roleOptions = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "CONTENT", label: "Nội dung" },
  { value: "FINANCE", label: "Tài chính" },
  { value: "SUPPORT", label: "Hỗ trợ" },
]

const MetricCard = ({ label, value, tone = "default" }: { label: string; value: number; tone?: "default" | "success" | "warning" }) => {
  const toneClass =
    tone === "success" ? "bg-emerald-50 text-emerald-700 border-emerald-100" : tone === "warning" ? "bg-amber-50 text-amber-700 border-amber-100" : "bg-slate-50 text-slate-800 border-slate-100"
  return (
    <div className={`rounded-2xl border p-3 shadow-sm ${toneClass}`}>
      <p className="text-xs font-semibold uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  )
}

const AdminAccountTable = () => {
  const [keyword, setKeyword] = useState("")
  const [sort, setSort] = useState(sortOptions[0].value)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [role, setRole] = useState("")
  const [enabled, setEnabled] = useState<"all" | "true" | "false">("all")
  const [verified, setVerified] = useState<"all" | "true" | "false">("all")
  const [modalMode, setModalMode] = useState<"create" | "edit">("create")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const debouncedKeyword = useDebounce(keyword, 400)

  const params: AdminAccountSearchParams = useMemo(
    () => ({
      keyword: debouncedKeyword || undefined,
      role: role || undefined,
      enabled: enabled === "all" ? undefined : enabled === "true",
      emailVerified: verified === "all" ? undefined : verified === "true",
      page,
      size,
      sort,
    }),
    [debouncedKeyword, enabled, page, role, size, sort, verified],
  )

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminAccountList(params)
  const metrics = useAdminAccountMetrics(params)
  const detail = useAdminAccountDetail(selectedId ?? undefined)
  const createAccount = useCreateAdminAccount()
  const updateAccount = useUpdateAdminAccount()
  const toggleAccount = useToggleAdminAccount()
  const verifyEmail = useVerifyAdminEmail()

  const accounts = (data as any)?.content ?? []
  const totalPages = Math.max(1, (data as any)?.totalPages ?? 1)

  const handleOpenCreate = () => {
    setModalMode("create")
    setSelectedId(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (account: AdminAccount) => {
    setModalMode("edit")
    setSelectedId(account.id)
    setIsModalOpen(true)
  }

  const handleSubmit = async (payload: any) => {
    if (modalMode === "edit" && selectedId) {
      await updateAccount.mutateAsync({ id: selectedId, payload })
    } else {
      await createAccount.mutateAsync(payload)
    }
  }

  const handleToggle = async (account: AdminAccount) => {
    await toggleAccount.mutateAsync({ id: account.id, enabled: !account.enabled })
  }

  const handleVerifyEmail = async (id: string) => {
    await verifyEmail.mutateAsync(id)
  }

  const handleResetFilters = async () => {
    setKeyword("")
    setRole("")
    setEnabled("all")
    setVerified("all")
    setSort(sortOptions[0].value)
    setPage(0)
    setSize(10)
    await refetch()
  }

  const handleRefresh = async () => {
    setPage(0)
    await refetch()
  }

  return (
    <div className="space-y-4">
      <ComponentCard title="Tổng quan tài khoản" desc="Một số chỉ số nhanh về tài khoản admin.">
        <div className="grid gap-3 md:grid-cols-4">
          <MetricCard label="Tổng" value={metrics.data?.total ?? 0} />
          <MetricCard label="Đang hoạt động" value={metrics.data?.active ?? 0} tone="success" />
          <MetricCard label="Bị vô hiệu" value={metrics.data?.inactive ?? 0} tone="warning" />
          <MetricCard label="Email đã xác minh" value={metrics.data?.verified ?? 0} />
        </div>
      </ComponentCard>

      <ComponentCard title="Quản lý tài khoản" desc="Tìm kiếm, phân quyền, bật/tắt và xác minh email.">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative h-11 w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={keyword}
                onChange={(event) => {
                  setKeyword(event.target.value)
                  setPage(0)
                }}
                className="h-11 w-full rounded-lg border border-gray-200 px-4 pl-9 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Tìm email, tên..."
              />
            </div>
            <select
              value={role}
              onChange={(event) => {
                setRole(event.target.value)
                setPage(0)
              }}
              className="h-11 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Tất cả vai trò</option>
              {roleOptions.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <select
              value={enabled}
              onChange={(event) => {
                setEnabled(event.target.value as any)
                setPage(0)
              }}
              className="h-11 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">Tất cả</option>
              <option value="true">Đang hoạt động</option>
              <option value="false">Bị vô hiệu</option>
            </select>
            <select
              value={verified}
              onChange={(event) => {
                setVerified(event.target.value as any)
                setPage(0)
              }}
              className="h-11 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">Email bất kỳ</option>
              <option value="true">Email đã xác minh</option>
              <option value="false">Chưa xác minh</option>
            </select>
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value)
                setPage(0)
              }}
              className="h-11 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleResetFilters} disabled={isFetching}>
              Đặt lại
            </Button>
            <Button variant="outline" onClick={handleRefresh} startIcon={<RefreshCcw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />} disabled={isFetching}>
              Làm mới
            </Button>
            <Button onClick={handleOpenCreate} startIcon={<Plus className="h-4 w-4" />}>
              Thêm tài khoản
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[1000px] divide-y divide-slate-100">
            <TableHeader className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <TableRow>
                <TableCell isHeader className="px-4 py-3 text-left">Tài khoản</TableCell>
                <TableCell isHeader className="px-4 py-3 text-left">Email</TableCell>
                <TableCell isHeader className="px-4 py-3 text-left">Vai trò</TableCell>
                <TableCell isHeader className="px-4 py-3 text-left">Trạng thái</TableCell>
                <TableCell isHeader className="px-4 py-3 text-left">Email</TableCell>
                <TableCell isHeader className="px-4 py-3 text-left">Tạo lúc</TableCell>
                <TableCell isHeader className="px-4 py-3 text-right">Thao tác</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-6 py-10 text-center text-slate-600">
                    <div className="flex items-center justify-center gap-3">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      Đang tải danh sách...
                    </div>
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-6 py-10 text-center text-red-600">
                    <div className="space-y-3">
                      <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu."}</p>
                      <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                        Thử lại
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : accounts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="px-6 py-10 text-center text-slate-500">
                    Không có tài khoản phù hợp.
                  </TableCell>
                </TableRow>
              ) : (
                accounts.map((account: AdminAccount) => (
                  <TableRow key={account.id} className="border-b border-slate-50 last:border-0">
                    <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">
                      <p>{[account.lastName, account.firstName].filter(Boolean).join(" ") || account.username || "—"}</p>
                      <p className="text-xs text-slate-500">ID: {account.id}</p>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-slate-700">{account.email}</TableCell>
                    <TableCell className="px-4 py-3 text-sm text-slate-700">
                      {account.roles?.length ? (
                        <div className="flex flex-wrap gap-2">
                          {account.roles.map((role) => (
                            <Badge key={role} variant="light" color="light" size="sm">
                              {role}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Badge variant="light" color={account.enabled ? "success" : "warning"}>
                        {account.enabled ? "Hoạt động" : "Đã tắt"}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Badge variant="light" color={account.emailVerified ? "success" : "warning"}>
                        {account.emailVerified ? "Đã xác minh" : "Chưa xác minh"}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm text-slate-700">{account.createdDate ?? "—"}</TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {!account.emailVerified && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-orange-200 text-orange-700 hover:bg-orange-50"
                            startIcon={<MailCheck className="h-4 w-4" />}
                            onClick={() => handleVerifyEmail(account.id)}
                          >
                            Xác minh
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-orange-200 text-orange-700 hover:bg-orange-50"
                          startIcon={<Eye className="h-4 w-4" />}
                          onClick={() => handleOpenEdit(account)}
                        >
                          Chi tiết
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          startIcon={<ShieldCheck className="h-4 w-4" />}
                          className={`border-orange-200 ${account.enabled ? "text-orange-700 hover:bg-orange-50" : "text-emerald-700 hover:bg-emerald-50"}`}
                          onClick={() => handleToggle(account)}
                        >
                          {account.enabled ? "Vô hiệu" : "Kích hoạt"}
                        </Button>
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

      <AdminAccountForm
        mode={modalMode}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedId(null)
        }}
        initial={modalMode === "edit" ? detail.data ?? undefined : undefined}
        onSubmit={handleSubmit}
      />
    </div>
  )
}

export default AdminAccountTable
