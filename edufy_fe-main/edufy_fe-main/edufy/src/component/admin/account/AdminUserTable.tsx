"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronDown, Eye, Filter, KeyRound, Loader2, Lock, RefreshCcw, Search, Unlock } from "lucide-react"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import Button from "@/src/component/admin/ui/button/Button"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import useDebounce from "@/src/hook/useDebounce"
import { useAdminUsers, useToggleAdminUser } from "@/src/hook/admin/useAdminUsers"
import type { AdminRealmUser } from "@/src/type/admin/user"
import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"
import ResetAdminPasswordDialog from "@/src/component/admin/account/ResetAdminPasswordDialog"
import AdminUserDetailDialog from "@/src/component/admin/account/AdminUserDetailDialog"
import { useAuth } from "@/src/hook/useAuth"
import { resolveAdminScope } from "@/src/util/admin-access"

const getDisplayName = (user: AdminRealmUser) => {
  const fullName = [user.lastName, user.firstName].filter(Boolean).join(" ")
  return fullName || user.username || user.email || "—"
}

const roleOptions = ["account", "customer", "finance", "schedule", "student", "tutor"] as const
type RoleFilter = (typeof roleOptions)[number]
const roleLabels: Record<RoleFilter, string> = {
  account: "Tài khoản",
  customer: "CSKH",
  finance: "Tài chính",
  schedule: "Lịch học",
  student: "Học viên",
  tutor: "Gia sư",
}

type FilterDropdownProps = {
  label: string
  iconColor: string
  options: Array<{ value: string; label: string }>
  value: string
  onChange: (value: string) => void
}

const FilterDropdown = ({ label, iconColor, options, value, onChange }: FilterDropdownProps) => {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const selected = options.find((option) => option.value === value)?.label ?? label

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-11 items-center gap-2 rounded-full border border-slate-200 px-4 text-sm font-medium text-slate-600 shadow-sm transition hover:border-primary/60 hover:text-primary"
      >
        <Filter className="h-4 w-4" style={{ color: iconColor }} />
        <span>{label}</span>
        <span className="text-sm font-semibold text-slate-900">{selected}</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute z-20 mt-2 min-w-[220px] rounded-2xl border border-slate-100 bg-white/95 p-2 text-left shadow-xl backdrop-blur">
          {options.map((option) => {
            const active = option.value === value
            return (
              <button
                type="button"
                key={option.value}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition ${
                  active ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"
                }`}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
              >
                <span>{option.label}</span>
                {active && <span className="text-xs font-semibold">Đang dùng</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

const AdminUserTable = () => {
  const { user } = useAuth()
  const adminScope = resolveAdminScope(user)
  const [keyword, setKeyword] = useState("")
  const [status, setStatus] = useState<"all" | "true" | "false">("all")
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [role, setRole] = useState<RoleFilter | "all">("all")

  const debouncedKeyword = useDebounce(keyword, 400)

  const availableRoleOptions = useMemo(() => {
    if (adminScope === "account") {
      return roleOptions.filter((option) => option !== "account")
    }
    return roleOptions
  }, [adminScope])

  useEffect(() => {
    if (adminScope === "account" && role === "account") {
      setRole("all")
    }
  }, [adminScope, role])

  const params = useMemo(
    () => ({
      page,
      size,
      keyword: debouncedKeyword || undefined,
      enabled: status === "all" ? undefined : status === "true",
      role: role === "all" ? undefined : role,
    }),
    [debouncedKeyword, page, role, size, status],
  )

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminUsers(params, { scope: adminScope })
  const toggleUser = useToggleAdminUser()

  const users = data?.items ?? []
  const [displayedUsers, setDisplayedUsers] = useState<AdminRealmUser[]>([])
  const [targetUser, setTargetUser] = useState<{ user: AdminRealmUser; action: "enable" | "disable" } | null>(null)
  const [resetPasswordUser, setResetPasswordUser] = useState<AdminRealmUser | null>(null)
  const [detailUserId, setDetailUserId] = useState<string | null>(null)

  useEffect(() => {
    if (Array.isArray(data?.items)) {
      setDisplayedUsers(data.items ?? [])
    } else if (!isFetching && !isLoading) {
      setDisplayedUsers([])
    }
  }, [data?.items, isFetching, isLoading])

  const totalPages = useMemo(() => {
    const meta = data?.metadata
    if (typeof meta?.totalPages === "number" && meta.totalPages > 0) {
      return meta.totalPages
    }
    const perPage = meta?.size ?? size
    const totalElements = meta?.totalElements ?? meta?.total
    if (typeof totalElements === "number" && perPage > 0) {
      return Math.max(1, Math.ceil(totalElements / perPage))
    }
    return 1
  }, [data?.metadata, size])

  const totalAccounts = useMemo(() => {
    const meta = data?.metadata
    if (typeof meta?.totalElements === "number") {
      return meta.totalElements
    }
    return displayedUsers.length
  }, [data?.metadata, displayedUsers.length])

  const isInitialLoading = isLoading && displayedUsers.length === 0
  const isEmptyResult = !isInitialLoading && !isError && displayedUsers.length === 0
  const showFetchingOverlay = isFetching && !isInitialLoading && displayedUsers.length > 0

  const handleReset = () => {
    setKeyword("")
    setStatus("all")
    setPage(0)
    setSize(10)
    setRole("all")
    void refetch()
  }

  const handleRefresh = () => {
    setPage(0)
    void refetch()
  }

  const isActionLoading = (userId: string, action: "enable" | "disable") => {
    return toggleUser.isPending && toggleUser.variables?.id === userId && toggleUser.variables?.action === action
  }

  const closeDialog = () => setTargetUser(null)

  const handleConfirm = () => {
    if (!targetUser) return
    toggleUser.mutate(
      { id: targetUser.user.id, action: targetUser.action },
      {
        onSuccess: () => {
          closeDialog()
        },
        onError: () => {
          closeDialog()
        },
      },
    )
  }

  return (
    <ComponentCard title="Quản lý tài khoản" desc="Theo dõi tài khoản.">
      <div className="flex flex-col gap-3 pb-4 lg:flex-row lg:items-center lg:justify-between">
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
              placeholder="Tìm username, email..."
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <FilterDropdown
              label="Trạng thái"
              iconColor="#f97316"
              options={[
                { value: "all", label: "Mọi trạng thái" },
                { value: "true", label: "Đang hoạt động" },
                { value: "false", label: "Đã vô hiệu" },
              ]}
              value={status}
              onChange={(value) => {
                setStatus(value as typeof status)
                setPage(0)
              }}
            />
            <FilterDropdown
              label="Vai trò"
              iconColor="#6366f1"
              options={[{ value: "all", label: "Mọi vai trò" }, ...availableRoleOptions.map((option) => ({ value: option, label: roleLabels[option] }))]}
              value={role}
              onChange={(value) => {
                setRole(value as RoleFilter | "all")
                setPage(0)
              }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleReset} disabled={isFetching}>
            Đặt lại
          </Button>
          <Button
            variant="outline"
            onClick={handleRefresh}
            startIcon={<RefreshCcw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />}
            disabled={isFetching}
          >
            Làm mới
          </Button>
        </div>
      </div>

      <div className="relative overflow-x-auto">
        {showFetchingOverlay && (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <div className="flex items-center gap-2 rounded-full border border-orange-100 bg-white/90 px-4 py-1 text-xs text-orange-600 shadow">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Đang tải trang mới...
            </div>
          </div>
        )}
        <Table className="min-w-[900px] divide-y divide-slate-100">
          <TableHeader className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <TableRow>
              <TableCell isHeader className="px-4 py-3 text-left">Họ tên</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Username</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Email</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Vai trò</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Trạng thái</TableCell>
              <TableCell isHeader className="px-4 py-3 text-right">Thao tác</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isInitialLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="px-6 py-10 text-center text-slate-600">
                  <div className="flex items-center justify-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    Đang tải danh sách tài khoản...
                  </div>
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={6} className="px-6 py-10 text-center text-red-600">
                  <div className="space-y-3">
                    <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu người dùng."}</p>
                    <Button onClick={() => void refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                      Thử lại
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : isEmptyResult ? (
              <TableRow>
                <TableCell colSpan={6} className="px-6 py-10 text-center text-slate-500">
                  Không tìm thấy tài khoản phù hợp.
                </TableCell>
              </TableRow>
            ) : (
              displayedUsers.map((user) => (
                <TableRow key={user.id} className="border-b border-slate-50 last:border-0">
                  <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">
                    <p>{getDisplayName(user)}</p>
                    <p className="text-xs text-slate-500">ID: {user.id}</p>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{user.username ?? "—"}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{user.email ?? "—"}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">
                    <div className="flex flex-wrap gap-2">
                      {(user.realmRoles ?? []).length ? (
                        (user.realmRoles ?? []).map((role) => (
                          <Badge key={role} variant="light" color={role?.toLowerCase() === "admin" ? "success" : "light"}>
                            {role}
                          </Badge>
                        ))
                      ) : (
                        <span>—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Badge variant="light" color={user.enabled ? "success" : "warning"}>
                      {user.enabled ? "Hoạt động" : "Đã tắt"}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-slate-200 text-slate-700 hover:bg-slate-50"
                        startIcon={<Eye className="h-4 w-4" />}
                        onClick={() => setDetailUserId(user.id)}
                      >
                        Chi tiết
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-amber-200 text-amber-700 hover:bg-amber-50"
                        startIcon={<KeyRound className="h-4 w-4" />}
                        onClick={() => setResetPasswordUser(user)}
                      >
                        Đặt lại mật khẩu
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        startIcon={<Lock className="h-4 w-4" />}
                        onClick={() => setTargetUser({ user, action: "disable" })}
                        disabled={!user.enabled || isActionLoading(user.id, "disable")}
                      >
                        {isActionLoading(user.id, "disable") ? "Đang khóa..." : "Khóa"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        startIcon={<Unlock className="h-4 w-4" />}
                        onClick={() => setTargetUser({ user, action: "enable" })}
                        disabled={user.enabled || isActionLoading(user.id, "enable")}
                      >
                        {isActionLoading(user.id, "enable") ? "Đang mở..." : "Mở"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 pt-4 text-sm text-slate-600 md:flex-row">
        <div className="flex items-center gap-2">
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
        <Pagination
          currentPage={page + 1}
          totalPages={totalPages}
          onPageChange={(targetPage) => {
            if (totalPages <= 0) return
            const clamped = Math.min(Math.max(targetPage, 1), totalPages)
            setPage(clamped - 1)
          }}
        />
      </div>

      <p className="mt-2 text-sm text-slate-500">
        Tổng số tài khoản: {totalAccounts.toLocaleString("vi-VN")}
        {totalPages > 0 ? ` · Trang ${page + 1}/${totalPages}` : ""}
      </p>

      <ConfirmDialog
        isOpen={Boolean(targetUser)}
        onClose={closeDialog}
        onConfirm={handleConfirm}
        title={targetUser?.action === "disable" ? "Khóa tài khoản?" : "Mở khóa tài khoản?"}
        description={
          targetUser ? (
            <p>
              Bạn có chắc muốn {targetUser.action === "disable" ? "khóa" : "mở"} tài khoản <span className="font-semibold">{targetUser.user.username ?? targetUser.user.email}</span>?
            </p>
          ) : undefined
        }
        confirmText={targetUser?.action === "disable" ? "Khóa" : "Mở khóa"}
        cancelText="Không"
        isLoading={toggleUser.isPending}
      />
      <ResetAdminPasswordDialog
        user={resetPasswordUser}
        isOpen={Boolean(resetPasswordUser)}
        onClose={() => setResetPasswordUser(null)}
      />
      <AdminUserDetailDialog userId={detailUserId} isOpen={Boolean(detailUserId)} onClose={() => setDetailUserId(null)} />
    </ComponentCard>
  )
}

export default AdminUserTable
