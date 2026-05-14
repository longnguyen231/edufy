"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { RefreshCcw, Search } from "lucide-react"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import Button from "@/src/component/admin/ui/button/Button"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import useDebounce from "@/src/hook/useDebounce"
import { useAdminUsers } from "@/src/hook/admin/useAdminUsers"
import type { AdminRealmUser } from "@/src/type/admin/user"

const hasAdminRole = (roles?: string[] | null) => roles?.some((role) => role?.toLowerCase() === "admin") ?? false

const getDisplayName = (user: AdminRealmUser) => {
  const fullName = [user.lastName, user.firstName].filter(Boolean).join(" ")
  return fullName || user.username || user.email || "—"
}

const AdminUserManagementCard = () => {
  const [keyword, setKeyword] = useState("")
  const [status, setStatus] = useState<"all" | "true" | "false">("all")

  const debouncedKeyword = useDebounce(keyword, 400)

  const params = useMemo(
    () => ({
      page: 0,
      size: 10,
      keyword: debouncedKeyword || undefined,
      enabled: status === "all" ? undefined : status === "true",
    }),
    [debouncedKeyword, status],
  )

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminUsers(params)

  const adminUsers = useMemo(() => {
    const items = data?.items ?? []
    return items.filter((user) => hasAdminRole(user.realmRoles))
  }, [data])

  const handleReset = () => {
    setKeyword("")
    setStatus("all")
    void refetch()
  }

  const totalSystemAccounts = useMemo(() => {
    const totalValue = data?.metadata.totalElements ?? data?.metadata.total
    return typeof totalValue === "number" ? totalValue.toLocaleString("vi-VN") : "—"
  }, [data?.metadata])

  return (
    <ComponentCard title="Quản lý tài khoản" desc="Danh sách nhanh các tài khoản nội bộ có vai trò admin.">
      <div className="flex flex-col gap-3 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative h-11 w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              className="h-11 w-full rounded-lg border border-gray-200 px-4 pl-9 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Tìm username, email..."
            />
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as typeof status)}
            className="h-11 rounded-lg border border-gray-200 px-3 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="true">Đang hoạt động</option>
            <option value="false">Đã vô hiệu</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleReset} disabled={isFetching}>
            Đặt lại
          </Button>
          <Button
            variant="outline"
            onClick={() => void refetch()}
            startIcon={<RefreshCcw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />}
            disabled={isFetching}
          >
            Làm mới
          </Button>
          <Link
            href="/admin/accounts"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-orange-200 px-4 text-sm font-medium text-orange-700 transition hover:bg-orange-50"
          >
            Xem chi tiết
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table className="min-w-[700px] divide-y divide-slate-100">
          <TableHeader className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <TableRow>
              <TableCell isHeader className="px-4 py-3 text-left">
                Tài khoản
              </TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">
                Email
              </TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">
                Vai trò
              </TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">
                Trạng thái
              </TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="px-6 py-10 text-center text-slate-600">
                  Đang tải danh sách tài khoản...
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={4} className="px-6 py-10 text-center text-red-600">
                  <div className="space-y-3">
                    <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu người dùng."}</p>
                    <Button onClick={() => void refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                      Thử lại
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : adminUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="px-6 py-10 text-center text-slate-500">
                  Không tìm thấy tài khoản nào có vai trò admin.
                </TableCell>
              </TableRow>
            ) : (
              adminUsers.map((user) => (
                <TableRow key={user.id} className="border-b border-slate-50 last:border-0">
                  <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">
                    <p>{getDisplayName(user)}</p>
                    <p className="text-xs text-slate-500">ID: {user.id}</p>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{user.email ?? "—"}</TableCell>
                  <TableCell className="px-4 py-3">
                    <Badge variant="light" color="light">
                      admin
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Badge variant="light" color={user.enabled ? "success" : "warning"}>
                      {user.enabled ? "Hoạt động" : "Đã tắt"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="mt-4 flex flex-col gap-1 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
        <p>
          Hiển thị {adminUsers.length} tài khoản admin · Trang {((data?.metadata.page ?? 0) + 1).toLocaleString("vi-VN")}
        </p>
        <p>
          Tối đa {data?.metadata.size ?? params.size} tài khoản/trang · Tổng hệ thống: {totalSystemAccounts}
        </p>
      </div>
    </ComponentCard>
  )
}

export default AdminUserManagementCard
