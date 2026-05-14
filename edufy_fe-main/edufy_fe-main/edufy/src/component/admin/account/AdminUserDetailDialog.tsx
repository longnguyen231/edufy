"use client"

import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { useQuery } from "@tanstack/react-query"
import { BadgeCheck, Loader2, Shield, UserRound, X } from "lucide-react"

import Button from "@/src/component/admin/ui/button/Button"
import adminUserService from "@/src/service/admin/admin-user"
import type { AdminRealmUser } from "@/src/type/admin/user"

interface AdminUserDetailDialogProps {
  userId: string | null
  isOpen: boolean
  onClose: () => void
}

const InfoRow = ({ label, value }: { label: string; value?: string | null }) => (
  <div className="flex flex-col rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
    <span className="mt-1 text-base font-medium text-slate-900">{value ?? "—"}</span>
  </div>
)

const AdminUserDetailDialog = ({ userId, isOpen, onClose }: AdminUserDetailDialogProps) => {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  const enabled = Boolean(isOpen && userId)
  const { data, isLoading, isError, error, refetch } = useQuery<AdminRealmUser>({
    queryKey: ["admin-user-detail", userId],
    queryFn: async () => {
      if (!userId) throw new Error("Không tìm thấy ID tài khoản")
      return adminUserService.getById(userId)
    },
    enabled,
  })

  const fullName = useMemo(() => {
    if (!data) return "—"
    const composed = [data.lastName, data.firstName].filter(Boolean).join(" ")
    return composed || data.username || data.email || data.id
  }, [data])

  if (!isOpen || !mounted) {
    return null
  }

  const body = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center gap-3 py-10 text-slate-600">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p>Đang tải thông tin tài khoản...</p>
        </div>
      )
    }

    if (isError) {
      return (
        <div className="flex flex-col items-center gap-3 py-10 text-center text-red-600">
          <p>{error instanceof Error ? error.message : "Không thể tải thông tin tài khoản."}</p>
          <Button onClick={() => void refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
            Thử lại
          </Button>
        </div>
      )
    }

    if (!data) {
      return <p className="py-10 text-center text-slate-500">Không tìm thấy thông tin người dùng.</p>
    }

    return (
      <div className="space-y-4">
        <InfoRow label="Họ tên" value={fullName} />
        <div className="grid gap-4 md:grid-cols-2">
          <InfoRow label="Username" value={data.username} />
          <InfoRow label="Email" value={data.email} />
          <InfoRow label="ID hệ thống" value={data.id} />
          <InfoRow label="Trạng thái" value={data.enabled ? "Đang hoạt động" : "Đã khóa"} />
        </div>
        <div className="space-y-2 rounded-2xl bg-slate-50 px-4 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vai trò</p>
          {data.realmRoles?.length ? (
            <div className="flex flex-wrap gap-2">
              {data.realmRoles.map((role) => (
                <span key={role} className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                  {role}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600">Chưa gán vai trò nào.</p>
          )}
        </div>
      </div>
    )
  }

  return createPortal(
    <div className="fixed inset-0 z-[210000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl rounded-3xl border border-white/60 bg-white p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <UserRound className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-primary">Thông tin tài khoản</p>
            <h2 className="text-2xl font-semibold text-slate-900">Chi tiết người dùng hệ thống</h2>
          </div>
        </div>
        {body()}
        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-100 pt-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <BadgeCheck className="h-4 w-4 text-primary" />
            Dữ liệu đồng bộ từ máy chủ
          </div>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Truy cập chỉ dành cho admin
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={onClose} className="rounded-2xl px-6">
            Đóng
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default AdminUserDetailDialog
